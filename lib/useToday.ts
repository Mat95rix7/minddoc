"use client";
import { useSyncExternalStore } from "react";
import { msUntilNextMidnight, todayISO, type ISODate } from "@/domain";

let current: ISODate | null = typeof window === "undefined" ? null : todayISO();
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function refresh() {
  const next = todayISO();
  if (next === current) return;
  current = next;
  listeners.forEach((listener) => listener());
}

function schedule() {
  if (typeof window === "undefined") return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    refresh();
    schedule();
  }, msUntilNextMidnight());
}

function resync() {
  if (document.visibilityState !== "visible") return;
  refresh();
  schedule();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    current = todayISO();
    schedule();
    document.addEventListener("visibilitychange", resync);
    window.addEventListener("focus", resync);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearTimeout(timer);
      timer = undefined;
      document.removeEventListener("visibilitychange", resync);
      window.removeEventListener("focus", resync);
    }
  };
}

function getSnapshot(): ISODate {
  // Sur le client, `current` est initialisé au chargement du module. Le repli couvre
  // uniquement les cas de rechargement à chaud où le module serait réévalué.
  return current ?? (current = todayISO());
}

function getServerSnapshot(): ISODate | null {
  return null;
}

/**
 * Date locale du jour, recalculée à minuit et au retour au premier plan.
 * `null` pendant le rendu serveur et l'hydratation : la date locale de l'utilisateur
 * ne peut pas être connue du serveur, et les pages affichent déjà « Chargement… ».
 */
export function useToday(): ISODate | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
