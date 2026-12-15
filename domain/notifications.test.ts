import { describe, expect, it } from "vitest";
import { buildReminderNotification } from "./notifications";

describe("buildReminderNotification", () => {
  it("formate un rappel unique avec le prénom", () => {
    const notice = buildReminderNotification(
      [{ type: "passport", personName: "Hugo", expiryDate: "2026-12-31" }],
      "2026-11-30",
    );
    expect(notice.title).toBe("Rappel MindDoc");
    expect(notice.body).toContain("Passeport de Hugo expire le 31/12/2026");
    expect(notice.url).toBe("/echeances");
    expect(notice.tag).toBe("minddoc-rappel-2026-11-30");
  });

  it("regroupe deux documents dans une seule notification", () => {
    const notice = buildReminderNotification(
      [
        { type: "passport", personName: "Hugo", expiryDate: "2026-12-31" },
        { type: "national_id", personName: "Léa", expiryDate: "2027-01-15" },
      ],
      "2026-11-30",
    );
    expect(notice.body).toContain("Passeport de Hugo (31/12/2026) et Carte d'identité de Léa (15/01/2027)");
  });

  it("résume les documents au-delà de deux", () => {
    const notice = buildReminderNotification(
      [
        { type: "passport", personName: "Hugo", expiryDate: "2026-12-31" },
        { type: "national_id", personName: "Léa", expiryDate: "2027-01-15" },
        { type: "visa", expiryDate: "2027-02-01" },
        { type: "other", personName: "Camille", expiryDate: "2027-03-01" },
      ],
      "2026-11-30",
    );
    expect(notice.body).toContain("et 2 autres documents arrivent à expiration");
  });
});
