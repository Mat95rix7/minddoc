import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearWriteError, getWriteError, reportWriteError, subscribeWriteError } from "./errors";

describe("erreurs d'écriture", () => {
  beforeEach(() => {
    clearWriteError();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("traduit les codes Firestore connus en message lisible", () => {
    reportWriteError({ code: "permission-denied" });
    expect(getWriteError()?.message).toMatch(/règles de sécurité/i);
  });

  it("utilise un message générique pour une erreur inconnue", () => {
    reportWriteError(new Error("boom"));
    expect(getWriteError()?.message).toMatch(/n'a pas pu être enregistrée/i);
    expect(getWriteError()?.code).toBeUndefined();
  });

  it("notifie les abonnés et se nettoie", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeWriteError(listener);
    reportWriteError({ code: "unavailable" });
    expect(listener).toHaveBeenCalledTimes(1);
    clearWriteError();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getWriteError()).toBeNull();
    unsubscribe();
    reportWriteError({ code: "unavailable" });
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
