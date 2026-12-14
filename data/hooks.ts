"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { sortPeople } from "@/domain";
import { useAuth } from "@/components/AuthProvider";
import { firebase } from "@/lib/firebase";
import { normalizeDocument, normalizePerson } from "./schema";
import type { IdDocument, Person } from "./types";

type Normalizer<T> = (value: unknown, fallbackId: string) => T | null;

// Lecture temps réel de families/{uid}/<name>. Retourne undefined pendant le chargement.
// Les données du cache local sont servies tout de suite, même hors ligne.
// Chaque élément est validé : une donnée corrompue est ignorée au lieu de faire planter un écran.
function useFamilyCollection<T>(name: "people" | "documents", normalize: Normalizer<T>): T[] | undefined {
  const { user, setSyncError } = useAuth();
  const uid = user?.uid;
  const [state, setState] = useState<{ uid: string; items: T[] }>();

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      collection(firebase().db, "families", uid, name),
      (snap) => {
        setSyncError(null);
        const items: T[] = [];
        for (const item of snap.docs) {
          const normalized = normalize(item.data(), item.id);
          if (normalized) items.push(normalized);
          else console.warn(`[firestore] ${name}/${item.id} ignoré : données invalides`);
        }
        setState({ uid, items });
      },
      (err) => {
        console.error(`Firestore (${name})`, err);
        setSyncError(err.code ?? "unknown");
      },
    );
  }, [uid, name, normalize, setSyncError]);

  return state && state.uid === uid ? state.items : undefined;
}

export function usePeople() {
  const people = useFamilyCollection<Person>("people", normalizePerson);
  // Firestore renvoie les documents par identifiant : on impose un ordre lisible et stable.
  return useMemo(() => (people ? sortPeople(people) : undefined), [people]);
}

export const useDocuments = () => useFamilyCollection<IdDocument>("documents", normalizeDocument);

// --- Nom affiché : choisi par chacun, enregistré uniquement sur cet appareil (rien dans Firestore). ---
const listeners = new Set<() => void>();
const nameKey = (uid: string) => `minddoc.displayName.${uid}`;

function readName(uid: string) {
  try {
    return localStorage.getItem(nameKey(uid)) ?? "";
  } catch {
    return "";
  }
}

/**
 * Enregistre le nom sur cet appareil ; une valeur vide revient au nom du compte Google.
 * Retourne false si le stockage local est indisponible : l'écran peut alors le signaler.
 */
export function setLocalDisplayName(uid: string, name: string): boolean {
  const clean = name.trim().slice(0, 60);
  let stored = true;
  try {
    if (clean) localStorage.setItem(nameKey(uid), clean);
    else localStorage.removeItem(nameKey(uid));
  } catch {
    stored = false; // navigation privée, quota ou stockage désactivé
  }
  listeners.forEach((l) => l());
  return stored;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb); // autres onglets
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
}

/** Nom choisi sur cet appareil, sinon nom du compte Google, sinon e-mail. */
export function useDisplayName() {
  const { user } = useAuth();
  const uid = user?.uid;
  const custom = useSyncExternalStore(subscribe, () => (uid ? readName(uid) : ""), () => "");
  const name = custom || user?.displayName || user?.email || "";
  return { name, custom };
}