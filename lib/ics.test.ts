import { describe, expect, it } from "vitest";
import { buildICS, foldIcsLine, type IcsEvent } from "./ics";

const event: IcsEvent = {
  uid: "doc-1-2026-12-31",
  date: "2026-12-31",
  title: "Passeport de Léa : à renouveler",
  description: "Expire le 31 déc. 2026. Pensez aux délais.",
};

describe("buildICS", () => {
  it("produit un calendrier valide avec les dates et l'UID", () => {
    const ics = buildICS([event]);

    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("VERSION:2.0");
    expect(ics).toContain("PRODID:-//MindDoc//FR");
    expect(ics).toContain("METHOD:PUBLISH");
    expect(ics).toContain("UID:doc-1-2026-12-31@minddoc");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
    expect(ics).toContain("DTEND;VALUE=DATE:20270101");
    expect(ics).toContain("SUMMARY:Passeport de Léa : à renouveler");
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics).toContain("TRIGGER:PT9H");
  });

  it("échappe les caractères réservés", () => {
    const ics = buildICS([
      { ...event, title: "Passeport, Léa; urgent\nligne", description: "a\\b" },
    ]);

    expect(ics).toContain("SUMMARY:Passeport\\, Léa\\; urgent\\nligne");
    expect(ics).toContain("DESCRIPTION:a\\\\b");
  });

  it("neutralise les retours à la ligne dans l'UID", () => {
    const ics = buildICS([{ ...event, uid: "doc-1\r\nX-EVIL:injection" }]);

    expect(ics).not.toContain("\r\nX-EVIL:injection");
    expect(ics).toContain("UID:doc-1\\nX-EVIL:injection@minddoc");
  });
});

describe("foldIcsLine", () => {
  it("découpe à 75 octets avec une ligne de continuation", () => {
    const folded = foldIcsLine("A".repeat(80));

    expect(folded.split("\r\n")).toEqual(["A".repeat(75), ` ${"A".repeat(5)}`]);
  });

  it("ne coupe jamais un caractère accentué au milieu de son encodage UTF-8", () => {
    const folded = foldIcsLine("é".repeat(40));
    const lines = folded.split("\r\n");

    for (const line of lines) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
      expect(line).not.toContain("\uFFFD");
    }
    expect(lines[1].startsWith(" ")).toBe(true);
  });
});
