"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  GoogleAuthProvider, isSignInWithEmailLink, onAuthStateChanged, RecaptchaVerifier, sendSignInLinkToEmail,
  signInWithEmailLink, signInWithPhoneNumber, signInWithPopup, signOut as fbSignOut,
  type ConfirmationResult, type User,
} from "firebase/auth";
import { firebase } from "@/lib/firebase";

interface AuthCtx {
  user: User | null;
  loading: boolean;
  signInGoogle: () => Promise<void>;
  sendLink: (email: string) => Promise<void>;
  /** Envoie un code par SMS (numéro au format international). `box` accueille le reCAPTCHA invisible. */
  sendSms: (phone: string, box: HTMLElement) => Promise<void>;
  confirmSms: (code: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Dernière erreur de synchronisation Firestore (code), ou null si tout va bien. */
  syncError: string | null;
  setSyncError: (code: string | null) => void;
  /** Code d'erreur si le lien reçu par e-mail n'a pas pu être validé (expiré, déjà utilisé…). */
  linkError: string | null;
  /** Message de réussite affiché brièvement après une connexion. */
  notice: string | null;
}

const Ctx = createContext<AuthCtx | null>(null);
const EMAIL_KEY = "papiers.emailForSignIn";
let linkInFlight = false; // évite le double appel du mode développement (React StrictMode)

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
  const smsRef = useRef<ConfirmationResult | null>(null);

  function announce(text: string) {
    setNotice(text);
    setTimeout(() => setNotice(null), 6000);
  }

  useEffect(() => {
    const { auth } = firebase();

    // Retour depuis le lien reçu par e-mail
    if (isSignInWithEmailLink(auth, window.location.href) && !linkInFlight) {
      linkInFlight = true;
      const email = localStorage.getItem(EMAIL_KEY) ?? window.prompt("Confirmez votre adresse e-mail") ?? "";
      track("Connexion par lien e-mail", () => signInWithEmailLink(auth, email, window.location.href))
        .then(() => {
          localStorage.removeItem(EMAIL_KEY);
          announce("Connecté par lien e-mail.");
        })
        .catch((e: { code?: string }) => setLinkError(e.code ?? "unknown"))
        .finally(() => {
          linkInFlight = false;
          window.history.replaceState(null, "", window.location.pathname); // retire le code à usage unique de l'URL
        });
    }

    return onAuthStateChanged(auth, (u) => {
      console.info(`[auth] état : ${u ? `connecté (${u.providerData[0]?.providerId ?? "?"})` : "déconnecté"}`);
      setUser(u);
      setLoading(false);
    });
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
      localStorage.setItem(EMAIL_KEY, email);
    },
    sendSms: async (phone, box) => {
      const { auth } = firebase();
      await track("Envoi du SMS", async () => {
        // Un élément neuf à chaque essai : reCAPTCHA refuse de se rendre deux fois dans le même élément.
        const el = document.createElement("div");
        box.appendChild(el);
        const verifier = new RecaptchaVerifier(auth, el, { size: "invisible" });
        try {
          smsRef.current = await signInWithPhoneNumber(auth, phone, verifier);
        } finally {
          verifier.clear();
          el.remove();
        }
      });
    },
    confirmSms: async (code) => {
      await track("Validation du code SMS", async () => {
        if (!smsRef.current) throw { code: "auth/missing-verification-code" };
        await smsRef.current.confirm(code);
        smsRef.current = null;
      });
      announce("Connecté par SMS.");
    },
    signOut: () => track("Déconnexion", () => fbSignOut(firebase().auth)),
    syncError,
    setSyncError,
    linkError,
    notice,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}