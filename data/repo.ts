import { collection, deleteDoc, doc, getDocs, setDoc, writeBatch, type WriteBatch } from "firebase/firestore";
import { addDays, addMonths, nextReminderAt, todayISO } from "@/domain";
import { firebase } from "@/lib/firebase";
import type { IdDocument, Person } from "./types";

export const PERSON_COLORS = ["#0F6B5E", "#B4532A", "#5B4BA8", "#7A4E9E", "#1F5F8B"];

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

// Hors ligne, une écriture Firestore est appliquée en local tout de suite mais sa promesse
// n'est résolue qu'à la confirmation du serveur. On ne bloque donc jamais l'interface dessus.
const fire = (p: Promise<unknown>) => void p.catch((e) => console.error("Firestore", e));

async function commitInChunks(ops: ((b: WriteBatch) => void)[]) {
  const { db } = ctx();
  for (let i = 0; i < ops.length; i += 450) {
    const b = writeBatch(db);
    ops.slice(i, i + 450).forEach((op) => op(b));
    fire(b.commit());
  }
}

type DocInput = Omit<IdDocument, "id" | "nextReminderAt"> & { id?: string };

export const repo = {
  addPerson(firstName: string, isChild: boolean, index: number) {
    const person: Person = {
      id: uid(),
      firstName: firstName.trim(),
      isChild,
      color: PERSON_COLORS[index % PERSON_COLORS.length],
    };
    fire(setDoc(doc(col("people"), person.id), person));
    return person.id;
  },

  /** `docIds` : les documents de la personne (déjà connus de l'écran), supprimés avec elle. */
  deletePerson(id: string, docIds: string[]) {
    const documents = col("documents");
    const people = col("people");
    return commitInChunks([
      ...docIds.map((d) => (b: WriteBatch) => b.delete(doc(documents, d))),
      (b: WriteBatch) => b.delete(doc(people, id)),
    ]);
  },

  saveDocument(input: DocInput) {
    const d: IdDocument = {
      ...input,
      id: input.id ?? uid(),
      nextReminderAt: nextReminderAt(input.type, input.expiryDate),
    };
    fire(setDoc(doc(col("documents"), d.id), d));
    return d.id;
  },

  deleteDocument(id: string) {
    fire(deleteDoc(doc(col("documents"), id)));
  },

  async exportAll() {
    const [p, d] = await Promise.all([getDocs(col("people")), getDocs(col("documents"))]);
    return JSON.stringify(
      { version: 1, exportedAt: new Date().toISOString(), people: p.docs.map((x) => x.data()), documents: d.docs.map((x) => x.data()) },
      null, 2,
    );
  },

  async clearAll() {
    const [p, d] = await Promise.all([getDocs(col("people")), getDocs(col("documents"))]);
    await commitInChunks([...p.docs, ...d.docs].map((x) => (b: WriteBatch) => b.delete(x.ref)));
  },

  /** Remplace toutes les données par celles d'une sauvegarde JSON (aussi valable pour migrer l'ancienne version locale). */
  async importAll(json: string) {
    const data = JSON.parse(json);
    if (!Array.isArray(data?.people) || !Array.isArray(data?.documents)) throw new Error("Fichier invalide");
    await this.clearAll();
    const people = col("people");
    const documents = col("documents");
    await commitInChunks([
      ...(data.people as Person[]).map((p) => (b: WriteBatch) =>
        b.set(doc(people, p.id), { id: p.id, firstName: p.firstName, isChild: !!p.isChild, color: p.color })),
      ...(data.documents as IdDocument[]).map((d) => (b: WriteBatch) =>
        b.set(doc(documents, d.id), {
          id: d.id, personId: d.personId, type: d.type, issueDate: d.issueDate, expiryDate: d.expiryDate,
          nextReminderAt: nextReminderAt(d.type, d.expiryDate),
        })),
    ]);
  },

  seedDemo() {
    const today = todayISO();
    const camille = this.addPerson("Camille", false, 0);
    const hugo = this.addPerson("Hugo", false, 1);
    const lea = this.addPerson("Léa", true, 2);
    this.saveDocument({ personId: hugo, type: "national_id", expiryDate: addDays(today, 12) });
    this.saveDocument({ personId: lea, type: "passport", issueDate: addMonths(today, -50), expiryDate: addMonths(today, 4) });
    this.saveDocument({ personId: camille, type: "driving_license", expiryDate: addMonths(today, 52) });
    this.saveDocument({ personId: camille, type: "passport", expiryDate: addMonths(today, 26) });
  },
};