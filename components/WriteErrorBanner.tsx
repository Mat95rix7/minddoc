"use client";
import { useSyncExternalStore } from "react";
import { clearWriteError, getWriteError, subscribeWriteError } from "@/data/errors";
import { Feedback } from "./Feedback";

/** Rend visible toute écriture Firestore refusée, au lieu de la laisser dans la console. */
export function WriteErrorBanner() {
  const error = useSyncExternalStore(subscribeWriteError, getWriteError, () => null);
  if (!error) return null;
  return (
    <div className="mb-4">
      <Feedback status={{ kind: "error", text: error.message }} onDismiss={clearWriteError} />
    </div>
  );
}
