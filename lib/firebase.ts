import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { Auth, connectAuthEmulator, getAuth } from "firebase/auth";
import {
  connectFirestoreEmulator, getFirestore, initializeFirestore,
  persistentLocalCache, persistentMultipleTabManager, type Firestore,
} from "firebase/firestore";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  // Requis par Firebase Cloud Messaging pour obtenir un jeton d'appareil.
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};

const REQUIRED_KEYS = ["apiKey", "authDomain", "projectId", "appId"] as const;

let cached: { app: FirebaseApp; auth: Auth; db: Firestore } | undefined;

/** Évite un écran « Connexion… » sans fin quand .env.local est absent ou incomplet. */
function assertConfig() {
  const missing = REQUIRED_KEYS.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(
      `Configuration Firebase incomplète (${missing.join(", ")}). Renseignez .env.local à partir de .env.example.`,
    );
  }
}

/**
 * App Check protège Firestore/Auth contre les appelants qui ne passent pas par l'application.
 * Il n'est initialisé que si une clé reCAPTCHA v3 est fournie : l'application reste utilisable
 * sans, et l'émulateur local n'a pas besoin de reCAPTCHA.
 */
function initAppCheck(app: FirebaseApp) {
  const siteKey = process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY;
  if (!siteKey || process.env.NEXT_PUBLIC_USE_EMULATORS === "true") return;
  if (typeof window === "undefined") return;

  const debugToken = process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN;
  if (debugToken && process.env.NODE_ENV !== "production") {
    (globalThis as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
      debugToken === "true" ? true : debugToken;
  }

  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (error) {
    // Déjà initialisé (rechargement à chaud) ou configuration refusée : ne pas bloquer l'application,
    // mais laisser une trace utile si App Check est appliqué dans la console Firebase.
    console.warn("[firebase] App Check non initialisé", error);
  }
}

/**
 * Initialisation paresseuse : n'est appelée que dans le navigateur (effets, gestionnaires),
 * jamais pendant le rendu serveur ni le build.
 */
export function firebase() {
  if (cached) return cached;
  assertConfig();
  const app = getApps().length ? getApp() : initializeApp(config);
  // App Check doit être prêt avant le premier appel à Firestore ou Auth.
  initAppCheck(app);
  const auth = getAuth(app);

  let db: Firestore;
  try {
    // Cache local persistant : l'app reste utilisable hors ligne, synchronisation au retour du réseau.
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      ignoreUndefinedProperties: true,
    });
    } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[firebase] Firestore déjà initialisé, réutilisation", error);
    }
    db = getFirestore(app);
  }

  if (process.env.NEXT_PUBLIC_USE_EMULATORS === "true") {
    const g = globalThis as { __fbEmu?: boolean };
    if (!g.__fbEmu) {
      g.__fbEmu = true;
      connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
      connectFirestoreEmulator(db, "127.0.0.1", 8080);
    }
  }
  return (cached = { app, auth, db });
}
