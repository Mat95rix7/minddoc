/** Erreur dont le message est destiné tel quel à l'utilisateur (fichier invalide, hors ligne…). */
export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataError";
  }
}

/**
 * Dernière erreur d'écriture Firestore, partagée par l'application.
 * Les écritures restent « fire-and-forget » pour ne pas bloquer l'interface hors ligne,
 * mais leurs erreurs doivent être visibles : elles ne peuvent plus rester dans la console.
 */
export interface WriteError {
  id: number;
  code?: string;
  message: string;
}

const MESSAGES: Record<string, string> = {
  "permission-denied": "Modification refusée par Firestore. Vérifiez que les règles de sécurité sont bien déployées.",
  unauthenticated: "Votre session a expiré. Reconnectez-vous pour enregistrer cette modification.",
  unavailable: "Connexion perdue : la modification n'a pas pu être enregistrée. Vérifiez vos données et réessayez.",
  "resource-exhausted": "Quota Firestore dépassé : la modification n'a pas été enregistrée.",
  "failed-precondition": "La base de données n'est pas prête. Réessayez dans un instant.",
  "invalid-argument": "La modification contient une valeur invalide et n'a pas été enregistrée.",
};

let current: WriteError | null = null;
let nextId = 1;
const listeners = new Set<() => void>();

function codeOf(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) return undefined;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function reportWriteError(error: unknown) {
  const code = codeOf(error);
  const message = (code && MESSAGES[code]) ?? "La modification n'a pas pu être enregistrée. Vos autres données restent intactes.";
  console.error("[firestore] écriture échouée", error);
  current = { id: nextId++, code, message };
  notify();
}

export function clearWriteError() {
  if (!current) return;
  current = null;
  notify();
}

export function subscribeWriteError(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getWriteError(): WriteError | null {
  return current;
}
