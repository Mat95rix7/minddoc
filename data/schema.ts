import {
  DOCUMENT_TYPES,
  isValidISODate,
  nextReminderAt,
  todayISO,
  type DocumentTypeId,
  type ISODate,
} from "@/domain";
import { MAX_FIRST_NAME, PERSON_COLORS } from "./constants";
import { DataError } from "./errors";
import type { IdDocument, Person } from "./types";

export interface Backup {
  people: Person[];
  documents: IdDocument[];
}

export interface ImportSummary {
  people: number;
  documents: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const nonEmptyString = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const clean = value.trim();
  return clean ? clean : null;
};

const isDocumentType = (value: unknown): value is DocumentTypeId =>
  typeof value === "string" && Object.prototype.hasOwnProperty.call(DOCUMENT_TYPES, value);

const COLOR_RE = /^#[0-9a-f]{6}$/i;

/**
 * Identifiants générés par l'application (UUID). On les restreint pour qu'ils restent
 * sûrs dans les URL et dans les chemins de documents Firestore (pas de « / »).
 */
const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const isValidId = (value: unknown): value is string =>
  typeof value === "string" && ID_RE.test(value);

/** Identifiant exact (sans trim) : il doit correspondre à la clé du document Firestore. */
function exactId(value: unknown, fallbackId?: string): string | null {
  if (typeof value === "string" && value.length > 0) return value;
  if (typeof fallbackId === "string" && fallbackId.length > 0) return fallbackId;
  return null;
}

/**
 * Convertit une valeur Firestore ou JSON en personne valide.
 * `fallbackId` permet d'utiliser l'identifiant du document Firestore si le champ `id` manque.
 * Retourne null plutôt que de laisser passer une donnée qui ferait planter l'interface.
 */
export function normalizePerson(value: unknown, fallbackId?: string): Person | null {
  if (!isRecord(value)) return null;

  const id = exactId(value.id, fallbackId);
  const firstName = nonEmptyString(value.firstName);
  if (!isValidId(id) || !firstName || firstName.length > MAX_FIRST_NAME) return null;
  if (typeof value.isChild !== "boolean") return null;

  const color =
    typeof value.color === "string" && COLOR_RE.test(value.color)
      ? value.color
      : PERSON_COLORS[0];

  return { id, firstName, isChild: value.isChild, color };
}

/** Convertit une valeur Firestore ou JSON en document valide, ou retourne null. */
export function normalizeDocument(value: unknown, fallbackId?: string): IdDocument | null {
  if (!isRecord(value)) return null;

  const id = exactId(value.id, fallbackId);
  const personId = value.personId;
  const type = value.type;
  const expiryDate = value.expiryDate;
  if (
    !isValidId(id) ||
    !isValidId(personId) ||
    !isDocumentType(type) ||
    !isValidISODate(expiryDate)
  ) return null;

  let issueDate: ISODate | undefined;
  if (value.issueDate !== undefined && value.issueDate !== null) {
    if (!isValidISODate(value.issueDate)) return null;
    issueDate = value.issueDate;
  }
  // Une date d'émission postérieure à l'expiration est une saisie incohérente.
  if (issueDate && issueDate > expiryDate) return null;

  const storedReminder = value.nextReminderAt;
  const reminder =
    storedReminder === undefined || storedReminder === null || !isValidISODate(storedReminder)
      ? null
      : storedReminder;

  return {
    id,
    personId,
    type,
    ...(issueDate ? { issueDate } : {}),
    expiryDate,
    nextReminderAt: reminder,
  };
}

/**
 * Valide entièrement une sauvegarde avant la moindre écriture Firestore.
 * Une seule donnée invalide fait échouer l'import : l'utilisateur garde ainsi ses données actuelles.
 */
export function parseBackup(json: string, today: ISODate = todayISO()): Backup {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new DataError("Ce fichier n'est pas un JSON valide.");
  }

  if (!isRecord(data)) throw new DataError("Ce fichier ne contient pas une sauvegarde.");
  if (data.version !== undefined && data.version !== 1) {
    throw new DataError("Cette version de sauvegarde n'est pas reconnue.");
  }
  if (!Array.isArray(data.people)) throw new DataError("La liste des personnes est absente ou invalide.");
  if (!Array.isArray(data.documents)) throw new DataError("La liste des documents est absente ou invalide.");

  const people: Person[] = [];
  const personIds = new Set<string>();
  data.people.forEach((raw, index) => {
    const person = normalizePerson(raw);
    if (!person) {
      throw new DataError(
        `Personne ${index + 1} : identifiant invalide (lettres, chiffres, - et _), prénom (1 à ${MAX_FIRST_NAME} caractères) ou statut enfant invalide.`,
      );
    }
    if (personIds.has(person.id)) {
      throw new DataError(`Personne ${index + 1} : l'identifiant « ${person.id} » est présent deux fois.`);
    }
    personIds.add(person.id);
    people.push(person);
  });

  const documents: IdDocument[] = [];
  const documentIds = new Set<string>();
  data.documents.forEach((raw, index) => {
    const document = normalizeDocument(raw);
    if (!document) {
      throw new DataError(
        `Document ${index + 1} : identifiant, type, personne ou date invalide (l'émission doit précéder l'expiration).`,
      );
    }
    if (!personIds.has(document.personId)) {
      throw new DataError(
        `Document ${index + 1} : la personne associée (${document.personId}) n'existe pas dans cette sauvegarde.`,
      );
    }
    if (documentIds.has(document.id)) {
      throw new DataError(`Document ${index + 1} : l'identifiant « ${document.id} » est présent deux fois.`);
    }
    documentIds.add(document.id);
    documents.push({
      ...document,
      nextReminderAt: nextReminderAt(document.type, document.expiryDate, today),
    });
  });

  return { people, documents };
}
