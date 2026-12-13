import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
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
};

let cached: { app: FirebaseApp; auth: Auth; db: Firestore } | undefined;

/**
 * Initialisation paresseuse : n'est appelée que dans le navigateur (effets, gestionnaires),
 * jamais pendant le rendu serveur ni le build.
 */
export function firebase() {
  if (cached) return cached;
  const app = getApps().length ? getApp() : initializeApp(config);
  const auth = getAuth(app);

  let db: Firestore;
  try {
    // Cache local persistant : l'app reste utilisable hors ligne, synchronisation au retour du réseau.
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      ignoreUndefinedProperties: true,
    });
  } catch {
    db = getFirestore(app); // déjà initialisé (rechargement à chaud en développement)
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
