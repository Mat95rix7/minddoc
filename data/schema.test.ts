import { describe, expect, it } from "vitest";
import { PERSON_COLORS } from "./constants";
import { DataError } from "./errors";
import { normalizeDocument, normalizePerson, parseBackup } from "./schema";

const backup = (overrides: Record<string, unknown> = {}) => ({
  version: 1,
  people: [{ id: "p1", firstName: "Camille", isChild: false, color: "#0F6B5E" }],
  documents: [{
    id: "d1",
    personId: "p1",
    type: "passport",
    issueDate: "2020-01-01",
    expiryDate: "2030-01-01",
    nextReminderAt: "2029-01-01",
  }],
  ...overrides,
});

const parse = (data: unknown, today = "2029-06-01") => parseBackup(JSON.stringify(data), today);

describe("parseBackup", () => {
  it("normalise une sauvegarde valide et recalcule le prochain rappel", () => {
    const result = parse(backup());
    expect(result.people).toHaveLength(1);
    expect(result.documents).toHaveLength(1);
    expect(result.documents[0]).toMatchObject({
      id: "d1",
      personId: "p1",
      type: "passport",
      expiryDate: "2030-01-01",
      nextReminderAt: "2029-07-01",
    });
  });

  it("retourne null pour le prochain rappel quand tout est passé", () => {
    const result = parse(backup(), "2031-01-01");
    expect(result.documents[0].nextReminderAt).toBeNull();
  });

  it("rejette un JSON invalide", () => {
    expect(() => parseBackup("{oops")).toThrow(DataError);
    expect(() => parseBackup("{oops")).toThrow(/JSON/);
  });

  it("rejette une version inconnue", () => {
    expect(() => parse(backup({ version: 2 }))).toThrow(/version/i);
  });

  it("rejette des listes absentes", () => {
    expect(() => parse({ version: 1, people: [] })).toThrow(/documents/i);
    expect(() => parse({ version: 1, documents: [] })).toThrow(/personnes/i);
  });

  it("rejette un identifiant qui ne peut pas servir de chemin Firestore ou d'URL", () => {
    expect(() => parse(backup({
      people: [{ id: "a/b", firstName: "Camille", isChild: false, color: "#0F6B5E" }],
      documents: [],
    }))).toThrow(/identifiant/i);
    expect(() => parse(backup({
      documents: [{ ...backup().documents[0], id: "d 1" }],
    }))).toThrow(/Document/);
  });

  it("rejette une date d'émission postérieure à l'expiration", () => {
    expect(() => parse(backup({
      documents: [{ ...backup().documents[0], issueDate: "2031-01-01" }],
    }))).toThrow(/Document/);
  });

  it("rejette un identifiant de personne en double", () => {
    expect(() => parse(backup({
      people: [
        { id: "p1", firstName: "Camille", isChild: false, color: "#0F6B5E" },
        { id: "p1", firstName: "Hugo", isChild: false, color: "#0F6B5E" },
      ],
    }))).toThrow(/deux fois/);
  });

  it("rejette un prénom vide ou trop long", () => {
    const person = { id: "p1", firstName: "", isChild: false, color: "#0F6B5E" };
    expect(() => parse(backup({ people: [person], documents: [] }))).toThrow(/prénom/i);
    expect(() => parse(backup({
      people: [{ ...person, firstName: "a".repeat(61) }],
      documents: [],
    }))).toThrow(/prénom/i);
  });

  it("rejette un statut enfant non booléen", () => {
    expect(() => parse(backup({
      people: [{ id: "p1", firstName: "Camille", color: "#0F6B5E" }],
      documents: [],
    }))).toThrow(/enfant/i);
  });

  it("rejette un type de document inconnu", () => {
    expect(() => parse(backup({
      documents: [{ ...backup().documents[0], type: "carte_vitale" }],
    }))).toThrow(/Document/);
  });

  it("rejette une date d'expiration impossible", () => {
    expect(() => parse(backup({
      documents: [{ ...backup().documents[0], expiryDate: "2030-02-30" }],
    }))).toThrow(/Document/);
  });

  it("rejette une date d'émission impossible", () => {
    expect(() => parse(backup({
      documents: [{ ...backup().documents[0], issueDate: "2020-02-30" }],
    }))).toThrow(/Document/);
  });

  it("rejette un document rattaché à une personne absente", () => {
    expect(() => parse(backup({
      documents: [{ ...backup().documents[0], personId: "inconnu" }],
    }))).toThrow(/personne associée/i);
  });

  it("rejette un identifiant de document en double", () => {
    expect(() => parse(backup({
      documents: [backup().documents[0], backup().documents[0]],
    }))).toThrow(/deux fois/);
  });

  it("remplace une couleur absente ou invalide par la couleur de repli", () => {
    const result = parse(backup({
      people: [{ id: "p1", firstName: "Camille", isChild: false, color: "bleu" }],
      documents: [],
    }));
    expect(result.people[0].color).toBe(PERSON_COLORS[0]);
  });
});

describe("normalizePerson", () => {
  it("accepte l'identifiant du document Firestore en repli", () => {
    expect(normalizePerson({ firstName: "Hugo", isChild: true }, "firestore-id")).toMatchObject({
      id: "firestore-id",
      firstName: "Hugo",
      isChild: true,
    });
  });

  it("ignore une donnée incomplète", () => {
    expect(normalizePerson({ id: "p1", isChild: false })).toBeNull();
    expect(normalizePerson(null)).toBeNull();
  });
});

describe("normalizeDocument", () => {
  it("accepte l'identifiant du document Firestore en repli", () => {
    expect(normalizeDocument({
      personId: "p1",
      type: "visa",
      expiryDate: "2030-01-01",
    }, "firestore-id")).toMatchObject({
      id: "firestore-id",
      personId: "p1",
      type: "visa",
      expiryDate: "2030-01-01",
      nextReminderAt: null,
    });
  });

  it("ignore une donnée corrompue", () => {
    expect(normalizeDocument({ id: "d1", personId: "p1", type: "inconnu", expiryDate: "2030-01-01" })).toBeNull();
    expect(normalizeDocument({ id: "d1", personId: "p1", type: "visa", expiryDate: "2030-02-30" })).toBeNull();
    expect(normalizeDocument({ id: "d1", personId: "p1", type: "visa" })).toBeNull();
    expect(normalizeDocument({ id: "d/1", personId: "p1", type: "visa", expiryDate: "2030-01-01" })).toBeNull();
    expect(normalizeDocument({
      id: "d1", personId: "p1", type: "visa",
      issueDate: "2031-01-01", expiryDate: "2030-01-01",
    })).toBeNull();
  });
});
