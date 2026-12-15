import { describe, expect, it } from "vitest";
import { computeReminderDates, nextReminderAfter, nextReminderAt } from "./reminders";

describe("computeReminderDates", () => {
  it("calcule et trie les rappels d'un passeport", () => {
    expect(computeReminderDates("passport", "2026-12-31")).toEqual([
      "2026-03-31",
      "2026-06-30",
      "2026-09-30",
      "2026-11-30",
      "2026-12-24",
    ]);
  });
});

describe("nextReminderAt", () => {
  it("retourne le prochain rappel à venir", () => {
    expect(nextReminderAt("passport", "2026-12-31", "2026-10-01")).toBe("2026-11-30");
  });

  it("retourne le rappel du jour même", () => {
    expect(nextReminderAt("passport", "2026-12-31", "2026-11-30")).toBe("2026-11-30");
  });

  it("retourne null quand tous les rappels sont passés", () => {
    expect(nextReminderAt("passport", "2026-12-31", "2026-12-25")).toBeNull();
  });
});

describe("nextReminderAfter", () => {
  it("saute le rappel du jour même", () => {
    expect(nextReminderAfter("passport", "2026-12-31", "2026-11-30")).toBe("2026-12-24");
    expect(nextReminderAfter("passport", "2026-12-31", "2026-10-01")).toBe("2026-11-30");
  });

  it("retourne null après le dernier rappel", () => {
    expect(nextReminderAfter("passport", "2026-12-31", "2026-12-24")).toBeNull();
  });
});
