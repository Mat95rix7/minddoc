import { describe, expect, it } from "vitest";
import { getStatus } from "./status";

describe("getStatus", () => {
  it("classe un passeport selon ses seuils (3 et 9 mois)", () => {
    expect(getStatus("passport", "2026-12-31", "2026-03-30").status).toBe("valid");
    expect(getStatus("passport", "2026-12-31", "2026-03-31").status).toBe("soon");
    expect(getStatus("passport", "2026-12-31", "2026-09-29").status).toBe("soon");
    expect(getStatus("passport", "2026-12-31", "2026-09-30").status).toBe("urgent");
    expect(getStatus("passport", "2026-12-31", "2026-12-31").status).toBe("urgent");
    expect(getStatus("passport", "2026-12-31", "2027-01-01").status).toBe("expired");
  });

  it("donne un nombre de jours négatif une fois expiré", () => {
    expect(getStatus("passport", "2026-12-31", "2027-01-10").daysLeft).toBe(-10);
  });
});
