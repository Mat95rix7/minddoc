"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { useAuth } from "@/components/AuthProvider";
import { firebase } from "@/lib/firebase";
import type { IdDocument, Person } from "./types";

// Lecture temps réel de families/{uid}/<name>. Retourne undefined pendant le chargement.
// Les données du cache local sont servies tout de suite, même hors ligne.
function useFamilyCollection<T>(name: "people" | "documents"): T[] | undefined {
  const { user, setSyncError } = useAuth();
  const uid = user?.uid;
  const [state, setState] = useState<{ uid: string; items: T[] }>();

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      collection(firebase().db, "families", uid, name),
      (snap) => {
        setSyncError(null);
        setState({ uid, items: snap.docs.map((d) => d.data() as T) });
      },
      (err) => {
        console.error(`Firestore (${name})`, err);
        setSyncError(err.code ?? "unknown");
      },
    );
  }, [uid, name, setSyncError]);

  return state && state.uid === uid ? state.items : undefined;
}

export const usePeople = () => useFamilyCollection<Person>("people");
export const useDocuments = () => useFamilyCollection<IdDocument>("documents");

// --- Nom affiché : choisi par chacun, enregistré uniquement sur cet appareil (rien dans Firestore). ---
const listeners = new Set<() => void>();
const nameKey = (uid: string) => `papiers.displayName.${uid}`;

function readName(uid: string) {
  try { return localStorage.getItem(nameKey(uid)) ?? ""; } catch { return ""; }
}

/** Enregistre le nom sur cet appareil ; une valeur vide revient au nom du compte Google. */
export function setLocalDisplayName(uid: string, name: string) {
  const clean = name.trim().slice(0, 60);
  try {
    if (clean) localStorage.setItem(nameKey(uid), clean);
    else localStorage.removeItem(nameKey(uid));
  } catch { /* stockage indisponible (navigation privée) : on ignore */ }
  listeners.forEach((l) => l());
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