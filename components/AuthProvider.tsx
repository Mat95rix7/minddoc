"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  GoogleAuthProvider, isSignInWithEmailLink, onAuthStateChanged, sendSignInLinkToEmail,
  signInWithEmailLink, signInWithPopup, signOut as fbSignOut, type User,
} from "firebase/auth";
import { firebase } from "@/lib/firebase";
import { disablePush } from "@/lib/push";

interface AuthCtx {
  user: User | null;
  loading: boolean;
  signInGoogle: () => Promise<void>;
  sendLink: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Dernière erreur de synchronisation Firestore (code), ou null si tout va bien. */
  syncError: string | null;
  setSyncError: (code: string | null) => void;
  /** Code d'erreur si le lien reçu par e-mail n'a pas pu être validé (expiré, déjà utilisé…). */
  linkError: string | null;
  /** Message de réussite affiché brièvement après une connexion. */
  notice: string | null;
  /** Configuration Firebase absente ou invalide, à afficher à la place de l'écran de connexion. */
  configError: string | null;
}

const Ctx = createContext<AuthCtx | null>(null);
const EMAIL_KEY = "minddoc.emailForSignIn";
let linkInFlight = false; // évite le double appel du mode développement (React StrictMode)

/** Le stockage local peut échouer (navigation privée, quota) : l'authentification ne doit pas en dépendre. */
function readStoredEmail(): string | null {
  try {
    return localStorage.getItem(EMAIL_KEY);
  } catch {
    return null;
  }
}

function storeEmail(email: string) {
  try {
    localStorage.setItem(EMAIL_KEY, email);
  } catch {
    /* le prompt de secours demandera l'adresse au retour du lien */
  }
}

function clearStoredEmail() {
  try {
    localStorage.removeItem(EMAIL_KEY);
  } catch {
    /* rien à faire : l'e-mail n'est pas indispensable après connexion */
  }
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return c;
}

/** Trace chaque opération d'authentification dans la console du navigateur (OK / ÉCHEC + code). */
async function track<T>(label: string, fn: () => Promise<T>): Promise<T> {
  console.info(`[auth] ${label} : en cours…`);
  try {
    const r = await fn();
    console.info(`[auth] ${label} : OK`);
    return r;
  } catch (e) {
    console.error(`[auth] ${label} : ÉCHEC`, (e as { code?: string }).code ?? e);
    throw e;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function announce(text: string) {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 6000);
  }

  useEffect(() => {
    return () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    };
  }, []);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    try {
      const { auth } = firebase();

      // Retour depuis le lien reçu par e-mail
      if (isSignInWithEmailLink(auth, window.location.href) && !linkInFlight) {
        linkInFlight = true;
        const email = (readStoredEmail() ?? window.prompt("Confirmez votre adresse e-mail") ?? "").trim();
        if (!email) {
          linkInFlight = false;
          // Différé : le message est affiché après le montage, sans rendu en cascade dans l'effet.
          queueMicrotask(() => setLinkError("auth/missing-email"));
        } else {
          track("Connexion par lien e-mail", () => signInWithEmailLink(auth, email, window.location.href))
            .then(() => {
              clearStoredEmail();
              announce("Connecté par lien e-mail.");
            })
            .catch((e: { code?: string }) => setLinkError(e.code ?? "unknown"))
            .finally(() => {
              linkInFlight = false;
              try {
                window.history.replaceState(null, "", window.location.pathname); // retire le code à usage unique de l'URL
              } catch {
                /* l'URL reste inchangée : sans gravité */
              }
            });
        }
      }

      unsubscribe = onAuthStateChanged(auth, (u) => {
        console.info(`[auth] état : ${u ? `connecté (${u.providerData[0]?.providerId ?? "?"})` : "déconnecté"}`);
        setUser(u);
        setSyncError(null);
        // Ne pas effacer une erreur de lien quand l'état initial « déconnecté » arrive après
        // l'échec de validation (le message doit rester visible).
        if (u) setLinkError(null);
        setLoading(false);
      });
    } catch (error) {
      console.error("[firebase] initialisation impossible", error);
      const message =
        error instanceof Error ? error.message : "Impossible d'initialiser Firebase.";
      // Différé : l'initialisation est un système externe, le rendu ne doit pas être
      // déclenché synchroniquement depuis le corps de l'effet.
      queueMicrotask(() => {
        if (cancelled) return;
        setConfigError(message);
        setLoading(false);
      });
    }

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const value: AuthCtx = {
    user,
    loading,
    signInGoogle: async () => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" }); // toujours demander quel compte Google utiliser
      await track("Connexion Google", () => signInWithPopup(firebase().auth, provider));
      announce("Connecté avec Google.");
    },
    sendLink: async (email) => {
      await track("Envoi du lien e-mail", () =>
        sendSignInLinkToEmail(firebase().auth, email, { url: window.location.origin, handleCodeInApp: true }),
      );
      // Après l'envoi : une panne de stockage ne doit pas faire croire que l'e-mail n'est pas parti.
      storeEmail(email);
    },
    signOut: async () => {
      const uid = user?.uid;
      if (uid) {
        // Retire l'appareil avant de fermer la session : les rappels de ce compte
        // ne doivent plus arriver sur un appareil déconnecté.
        try {
          await disablePush(uid);
        } catch (error) {
          console.warn("[push] désinscription à la déconnexion impossible", error);
        }
      }
      await track("Déconnexion", () => fbSignOut(firebase().auth));
      setLinkError(null);
    },
    syncError,
    setSyncError,
    linkError,
    notice,
    configError,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}