import {
  collection, deleteDoc, doc, getDocs, query, setDoc, updateDoc, where, writeBatch, type WriteBatch,
} from "firebase/firestore";
import { addDays, addMonths, nextReminderAt, todayISO } from "@/domain";
import { firebase } from "@/lib/firebase";
import { MAX_FIRST_NAME, PERSON_COLORS } from "./constants";
import { DataError, reportWriteError } from "./errors";
import { parseBackup, type ImportSummary } from "./schema";
import type { IdDocument, Person } from "./types";

const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

function ctx() {
  const { auth, db } = firebase();
  const owner = auth.currentUser?.uid;
  if (!owner) throw new Error("Non connecté");
  return { db, owner };
}

const col = (name: "people" | "documents") => {
  const { db, owner } = ctx();
  return collection(db, "families", owner, name);
};

/**
 * Écriture « fire-and-forget » : l'interface ne doit pas attendre le serveur (utile hors ligne).
 * En contrepartie, toute erreur doit remonter à l'écran, pas seulement dans la console.
 */
const fire = (promise: Promise<unknown>) => {
  void promise.catch(reportWriteError);
};

/** Les batches Firestore sont limités à 500 écritures ; on garde une marge de sécurité. */
async function commitInChunks(ops: ((batch: WriteBatch) => void)[]) {
  const { db } = ctx();
  for (let i = 0; i < ops.length; i += 450) {
    const batch = writeBatch(db);
    ops.slice(i, i + 450).forEach((op) => op(batch));
    await batch.commit();
  }
}

/** Une opération qui remplace ou supprime toutes les données exige une connexion fiable. */
function ensureOnline(message: string) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new DataError(message);
  }
}

type DocInput = Omit<IdDocument, "id" | "nextReminderAt"> & { id?: string };

function addPerson(firstName: string, isChild: boolean, index: number) {
  const clean = firstName.trim().slice(0, MAX_FIRST_NAME);
  const person: Person = {
    id: uid(),
    firstName: clean,
    isChild,
    color: PERSON_COLORS[index % PERSON_COLORS.length],
  };
  fire(setDoc(doc(col("people"), person.id), person));
  return person.id;
}

/** Modifie le prénom et le statut enfant ; la couleur est conservée. */
function updatePerson(id: string, firstName: string, isChild: boolean) {
  const clean = firstName.trim().slice(0, MAX_FIRST_NAME);
  if (!clean) return;
  fire(updateDoc(doc(col("people"), id), { firstName: clean, isChild }));
}

/** Crée un document, ou remplace le document existant si `id` est fourni (modification). */
function saveDocument(input: DocInput) {
  const document: IdDocument = {
    id: input.id ?? uid(),
    personId: input.personId,
    type: input.type,
    // Ne jamais écrire `issueDate: undefined` : le champ doit être absent du document.
    ...(input.issueDate ? { issueDate: input.issueDate } : {}),
    expiryDate: input.expiryDate,
    nextReminderAt: nextReminderAt(input.type, input.expiryDate),
  };
  fire(setDoc(doc(col("documents"), document.id), document));
  return document.id;
}

async function deletePerson(id: string) {
  const documents = col("documents");
  const people = col("people");
  try {
    // On interroge Firestore plutôt que de se fier à l'écran : cela supprime aussi les documents
    // invisibles ou ajoutés depuis un autre appareil, et évite de laisser des orphelins.
    const attached = await getDocs(query(documents, where("personId", "==", id)));
    await commitInChunks([
      ...attached.docs.map((item) => (batch: WriteBatch) => batch.delete(item.ref)),
      (batch: WriteBatch) => batch.delete(doc(people, id)),
    ]);
  } catch (error) {
    reportWriteError(error);
  }
}

function deleteDocument(id: string) {
  fire(deleteDoc(doc(col("documents"), id)));
}

async function exportAll() {
  const [people, documents] = await Promise.all([getDocs(col("people")), getDocs(col("documents"))]);
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      people: people.docs.map((item) => item.data()),
      documents: documents.docs.map((item) => item.data()),
    },
    null,
    2,
  );
}

async function clearAll() {
  ensureOnline("Vous êtes hors ligne. Reconnectez-vous à Internet pour supprimer toutes les données.");
  const [people, documents] = await Promise.all([getDocs(col("people")), getDocs(col("documents"))]);
  // Les documents d'abord : une interruption laisse une famille visible plutôt que des orphelins.
  await commitInChunks([...documents.docs, ...people.docs].map((item) => (batch: WriteBatch) =>
    batch.delete(item.ref),
  ));
}

/**
 * Remplace toutes les données par celles d'une sauvegarde JSON.
 * 1. la sauvegarde est entièrement validée (aucune écriture si elle est invalide) ;
 * 2. les nouvelles données sont écrites ;
 * 3. seulement ensuite, les anciennes données absentes de la sauvegarde sont supprimées.
 * Une coupure au milieu ne peut donc pas vider la famille.
 */
async function importAll(json: string): Promise<ImportSummary> {
  const backup = parseBackup(json);
  ensureOnline("Vous êtes hors ligne. Reconnectez-vous à Internet pour importer une sauvegarde.");

  const people = col("people");
  const documents = col("documents");
  const [existingPeople, existingDocuments] = await Promise.all([getDocs(people), getDocs(documents)]);

  const incomingPersonIds = new Set(backup.people.map((person) => person.id));
  const incomingDocumentIds = new Set(backup.documents.map((document) => document.id));

  const writes = [
    ...backup.people.map((person) => (batch: WriteBatch) =>
      batch.set(doc(people, person.id), person),
    ),
    ...backup.documents.map((document) => (batch: WriteBatch) =>
      batch.set(doc(documents, document.id), document),
    ),
  ];
  const deletes = [
    ...existingDocuments.docs
      .filter((item) => !incomingDocumentIds.has(item.id))
      .map((item) => (batch: WriteBatch) => batch.delete(item.ref)),
    ...existingPeople.docs
      .filter((item) => !incomingPersonIds.has(item.id))
      .map((item) => (batch: WriteBatch) => batch.delete(item.ref)),
  ];

  await commitInChunks(writes);
  await commitInChunks(deletes);

  return { people: backup.people.length, documents: backup.documents.length };
}

function seedDemo() {
  const today = todayISO();
  const camille = addPerson("Camille", false, 0);
  const hugo = addPerson("Hugo", false, 1);
  const lea = addPerson("Léa", true, 2);
  saveDocument({ personId: hugo, type: "national_id", expiryDate: addDays(today, 12) });
  saveDocument({ personId: lea, type: "passport", issueDate: addMonths(today, -50), expiryDate: addMonths(today, 4) });
  saveDocument({ personId: camille, type: "driving_license", expiryDate: addMonths(today, 52) });
  saveDocument({ personId: camille, type: "passport", expiryDate: addMonths(today, 26) });
}

export const repo = {
  addPerson,
  updatePerson,
  saveDocument,
  deletePerson,
  deleteDocument,
  exportAll,
  clearAll,
  importAll,
  seedDemo,
};