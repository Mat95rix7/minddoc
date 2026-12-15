import { describe, expect, it } from "vitest";
import { addDays, addMonths, daysBetween, isValidISODate, msUntilNextMidnight, todayISO, todayInTimeZone } from "./dates";

describe("addMonths", () => {
  it("ramène au dernier jour du mois quand le jour n'existe pas", () => {
    expect(addMonths("2025-01-31", 1)).toBe("2025-02-28");
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(addMonths("2025-03-31", -1)).toBe("2025-02-28");
  });

  it("gère le passage d'année et les années bissextiles", () => {
    expect(addMonths("2025-12-15", 1)).toBe("2026-01-15");
    expect(addMonths("2024-02-29", 12)).toBe("2025-02-28");
  });
});

describe("addDays", () => {
  it("traverse les mois et les années", () => {
    expect(addDays("2024-12-31", 1)).toBe("2025-01-01");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2025-01-01", -1)).toBe("2024-12-31");
  });
});

describe("daysBetween", () => {
  it("compte les jours dans les deux sens", () => {
    expect(daysBetween("2024-02-28", "2024-03-01")).toBe(2);
    expect(daysBetween("2024-03-01", "2024-02-28")).toBe(-2);
    expect(daysBetween("2024-06-01", "2024-06-01")).toBe(0);
  });
});

describe("todayISO", () => {
  it("utilise le fuseau local et non UTC", () => {
    expect(todayISO(new Date(2024, 0, 5, 23, 30))).toBe("2024-01-05");
    expect(todayISO(new Date(2024, 11, 31, 0, 1))).toBe("2024-12-31");
  });
});

describe("todayInTimeZone", () => {
  it("donne la date locale du fuseau demandé", () => {
    const lateUtc = new Date("2026-12-15T23:30:00Z");
    expect(todayInTimeZone("UTC", lateUtc)).toBe("2026-12-15");
    expect(todayInTimeZone("Europe/Paris", lateUtc)).toBe("2026-12-16");
    expect(todayInTimeZone("America/New_York", lateUtc)).toBe("2026-12-15");
  });
});

describe("msUntilNextMidnight", () => {
  it("compte les millisecondes jusqu'à minuit local", () => {
    // Calcul indépendant du fuseau et des changements d'heure éventuels.
    const late = new Date(2026, 4, 10, 23, 59, 0);
    const midnight = new Date(2026, 4, 10, 0, 0, 0);
    expect(msUntilNextMidnight(late)).toBe(new Date(2026, 4, 11).getTime() - late.getTime());
    expect(msUntilNextMidnight(midnight)).toBe(new Date(2026, 4, 11).getTime() - midnight.getTime());
  });

  it("garde un délai d'au moins une seconde", () => {
    expect(msUntilNextMidnight(new Date(2026, 4, 10, 23, 59, 59, 500))).toBe(1000);
  });
});

describe("isValidISODate", () => {
  it("accepte les dates réelles", () => {
    expect(isValidISODate("2024-02-29")).toBe(true);
    expect(isValidISODate("2030-12-31")).toBe(true);
  });

  it("rejette les dates impossibles et les mauvais formats", () => {
    expect(isValidISODate("2025-02-29")).toBe(false);
    expect(isValidISODate("2025-13-01")).toBe(false);
    expect(isValidISODate("2025-04-31")).toBe(false);
    expect(isValidISODate("2025-00-10")).toBe(false);
    expect(isValidISODate("2025-1-01")).toBe(false);
    expect(isValidISODate("")).toBe(false);
    expect(isValidISODate(null)).toBe(false);
    expect(isValidISODate(20250101)).toBe(false);
  });

  it("refuse les années que JavaScript interprète comme 19xx (aligné sur firestore.rules)", () => {
    expect(isValidISODate("0099-12-31")).toBe(false);
    expect(isValidISODate("0100-01-01")).toBe(true);
  });
});
