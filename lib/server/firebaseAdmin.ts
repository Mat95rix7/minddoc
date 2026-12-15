import { existsSync } from "node:fs";
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
  type ServiceAccount,
} from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getMessaging, type Messaging } from "firebase-admin/messaging";

export class AdminConfigError extends Error {}

function serviceAccountFromEnv(raw: string): ServiceAccount {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("{")) {
    throw new AdminConfigError(
      "FIREBASE_SERVICE_ACCOUNT_KEY doit contenir le JSON du compte de service, pas un chemin de fichier. " +
        "En local, renseignez plutôt GOOGLE_APPLICATION_CREDENTIALS avec le chemin du fichier JSON.",
    );
  }
  let parsed: { project_id?: unknown; client_email?: unknown; private_key?: unknown };
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new AdminConfigError(
      "FIREBASE_SERVICE_ACCOUNT_KEY n'est pas un JSON valide (collez le contenu du fichier de compte de service).",
    );
  }
  if (
    typeof parsed.project_id !== "string" ||
    typeof parsed.client_email !== "string" ||
    typeof parsed.private_key !== "string"
  ) {
    throw new AdminConfigError(
      "FIREBASE_SERVICE_ACCOUNT_KEY doit contenir project_id, client_email et private_key.",
    );
  }
  return {
    projectId: parsed.project_id,
    clientEmail: parsed.client_email,
    // Les sauts de ligne sont souvent échappés (\n) dans les variables d'environnement.
    privateKey: parsed.private_key.replace(/\\n/g, "\n"),
  };
}

/**
 * Initialise Firebase Admin (Firestore + FCM) pour les routes serveur.
 * Priorité au JSON du compte de service dans FIREBASE_SERVICE_ACCOUNT_KEY ;
 * sinon utilise les identifiants par défaut de Google (GOOGLE_APPLICATION_CREDENTIALS).
 */
export function getAdminServices(): { db: Firestore; messaging: Messaging } {
  let app = getApps()[0];
  if (!app) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    if (raw) {
      const account = serviceAccountFromEnv(raw);
      app = initializeApp({ credential: cert(account), projectId: account.projectId });
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
      if (!existsSync(credentialsPath)) {
        throw new AdminConfigError(
          "GOOGLE_APPLICATION_CREDENTIALS pointe vers un fichier introuvable.",
        );
      }
      const projectId =
        process.env.FIREBASE_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
      app = initializeApp({
        credential: applicationDefault(),
        ...(projectId ? { projectId } : {}),
      });
    } else {
      throw new AdminConfigError(
        "FIREBASE_SERVICE_ACCOUNT_KEY (ou GOOGLE_APPLICATION_CREDENTIALS) est absent : impossible d'envoyer les notifications.",
      );
    }
  }
  return { db: getFirestore(app), messaging: getMessaging(app) };
}
