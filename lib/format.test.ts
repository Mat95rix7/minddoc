import { describe, expect, it } from "vitest";
import type { IdDocument, Person } from "@/data/types";
import { buildViews, formatIn, formatLeft, progress, statusAriaLabel } from "./format";

const camille: Person = { id: "p1", firstName: "Camille", isChild: false, color: "#0F6B5E" };
const lea: Person = { id: "p2", firstName: "Léa", isChild: true, color: "#B4532A" };

const doc = (id: string, personId: string, expiryDate: string, issueDate?: string): IdDocument => ({
  id,
  personId,
  type: "passport",
  expiryDate,
  ...(issueDate ? { issueDate } : {}),
  nextReminderAt: null,
});

describe("formatLeft / formatIn", () => {
  it("adapte l'unité à l'échéance", () => {
    expect(formatLeft(-1)).toBe("Expiré");
    expect(formatLeft(12)).toBe("12 j");
    expect(formatLeft(121)).toBe("4 mois");
    expect(formatLeft(730)).toBe("2 ans");

    expect(formatIn(-3)).toBe("expiré depuis 3 jours");
    expect(formatIn(0)).toBe("aujourd'hui");
    expect(formatIn(1)).toBe("dans 1 jour");
    expect(formatIn(45)).toBe("dans 45 jours");
    expect(formatIn(365)).toBe("dans 12 mois");
  });
});

describe("buildViews", () => {
  it("associe les personnes, calcule les statuts et trie du plus urgent au moins urgent", () => {
    const views = buildViews(
      [
        doc("d1", "p1", "2030-01-01", "2020-01-01"),
        doc("d2", "p2", "2026-12-31", "2020-01-01"),
        doc("d3", "p1", "2026-10-01", "2020-01-01"),
      ],
      [camille, lea],
      "2026-12-13",
    );

    expect(views.map((view) => view.doc.id)).toEqual(["d3", "d2", "d1"]);
    expect(views[0]).toMatchObject({ person: camille, label: "Passeport", status: "expired", daysLeft: -73 });
    expect(views[1]).toMatchObject({ person: lea, status: "urgent", daysLeft: 18 });
    expect(views[2]).toMatchObject({ person: camille, status: "valid" });
  });

  it("garde un document dont la personne a disparu, sans planter", () => {
    const [view] = buildViews([doc("d1", "inconnu", "2030-01-01")], [camille], "2026-12-13");
    expect(view.person).toBeUndefined();
    expect(view.status).toBe("valid");
  });
});

describe("statusAriaLabel", () => {
  it("donne un libellé complet aux lecteurs d'écran", () => {
    const [view] = buildViews([doc("d1", "p1", "2026-12-25")], [camille], "2026-12-13");
    expect(statusAriaLabel(view)).toMatch(/À renouveler rapidement/);
    expect(statusAriaLabel(view)).toMatch(/dans 12 jours/);
  });
});

describe("progress", () => {
  it("reste entre 4 % et 100 %", () => {
    const [fresh] = buildViews([doc("d1", "p1", "2030-01-01", "2020-01-01")], [camille], "2020-01-01");
    const [expired] = buildViews([doc("d2", "p1", "2020-01-01", "2010-01-01")], [camille], "2021-01-01");
    expect(progress(fresh)).toBe(1);
    expect(progress(expired)).toBe(0);
  });
});
