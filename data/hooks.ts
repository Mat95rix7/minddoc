"use client";
import { useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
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

// --- Nom affiché : choisi par chacun, synchronisé entre appareils via families/{uid}/settings/profile. ---
const profileRef = (uid: string) => doc(firebase().db, "families", uid, "settings", "profile");
const legacyKey = (uid: string) => `minddoc.displayName.${uid}`; // ancien stockage local (migration)

/**
 * Enregistre le nom dans Firestore ; une valeur vide revient au nom du compte Google.
 * Ne pas attendre la promesse pour mettre l'interface à jour : hors ligne, elle ne se
 * résout qu'au retour du réseau (le cache local reflète déjà l'écriture).
 */
export function setDisplayName(uid: string, name: string): Promise<void> {
  return setDoc(profileRef(uid), { displayName: name.trim().slice(0, 60) }, { merge: true });
}

/** Nom choisi (synchronisé), sinon nom du compte Google, sinon e-mail. */
export function useDisplayName() {
  const { user } = useAuth();
  const uid = user?.uid;
  const [state, setState] = useState<{ uid: string; value: string }>();

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      profileRef(uid),
      (snap) => {
        const remote = snap.get("displayName");
        if (typeof remote === "string") {
          setState({ uid, value: remote });
          return;
        }
        // Migration unique : reprend le nom enregistré auparavant sur cet appareil.
        let legacy = "";
        try {
          legacy = localStorage.getItem(legacyKey(uid)) ?? "";
        } catch {
          // stockage local indisponible : rien à migrer
        }
        if (legacy) {
          setDisplayName(uid, legacy)
            .then(() => {
              try { localStorage.removeItem(legacyKey(uid)); } catch {}
            })
            .catch((e) => console.warn("[profil] migration du nom impossible", e));
        }
        setState({ uid, value: legacy });
      },
      (err) => console.error("Firestore (profil)", err),
    );
  }, [uid]);

  const custom = state && state.uid === uid ? state.value : "";
  const name = custom || user?.displayName || user?.email || "";
  return { name, custom };
}