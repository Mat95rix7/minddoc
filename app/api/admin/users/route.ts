import { NextResponse } from "next/server";
import { getAuth, type UserRecord } from "firebase-admin/auth";
import { AdminConfigError, getAdminServices } from "@/lib/server/firebaseAdmin"; // adapte le chemin à ton fichier

// À adapter si tes données sont rangées ailleurs dans Firestore.
const USERS_COLLECTION = "families";
const PEOPLE_COLLECTION = "people";
const DOCUMENTS_COLLECTION = "documents";

export type AdminUser = {
  uid: string;
  email: string | null;
  name: string | null;
  createdAt: string;
  lastSignIn: string | null;
  people: number;
  documents: number;
};

const reply = (error: string, status: number) => NextResponse.json({ error }, { status });

// Liste tous les comptes (1000 par page).
async function listAccounts() {
  const auth = getAuth();
  const accounts: UserRecord[] = [];
  let pageToken: string | undefined;

  do {
    const page = await auth.listUsers(1000, pageToken);
    accounts.push(...page.users);
    pageToken = page.pageToken;
  } while (pageToken);

  return accounts;
}

// Une seule requête pour toutes les familles, puis comptage par famille.
async function countByUser(
  db: ReturnType<typeof getAdminServices>["db"],
  collection: string,
) {
  // select() sans argument : le contenu des documents n'est pas téléchargé.
  const snap = await db.collectionGroup(collection).select().get();
  const counts = new Map<string, number>();

  for (const doc of snap.docs) {
    const owner = doc.ref.parent.parent;
    if (owner?.parent.id !== USERS_COLLECTION) continue;
    counts.set(owner.id, (counts.get(owner.id) ?? 0) + 1);
  }

  return counts;
}

export async function GET(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return reply("unauthorized", 401);

  try {
    const { db } = getAdminServices();
    const auth = getAuth(); // utilise l'application déjà initialisée par getAdminServices()

    let uid: string;
    try {
      uid = (await auth.verifyIdToken(token)).uid;
    } catch {
      return reply("unauthorized", 401);
    }

    const adminUid = process.env.ADMIN_UID ?? process.env.NEXT_PUBLIC_ADMIN_UID;
    if (!adminUid || uid !== adminUid) return reply("forbidden", 403);

    const start = Date.now();

    const [accounts, people, documents] = await Promise.all([
      listAccounts(),
      countByUser(db, PEOPLE_COLLECTION),
      countByUser(db, DOCUMENTS_COLLECTION),
    ]);

    console.log(`[admin] chargement : ${Date.now() - start} ms`);

    const users: AdminUser[] = accounts.map((u) => ({
      uid: u.uid,
      email: u.email ?? null,
      name: u.displayName ?? null,
      createdAt: u.metadata.creationTime,
      lastSignIn: u.metadata.lastRefreshTime || u.metadata.lastSignInTime || null,
      people: people.get(u.uid) ?? 0,
      documents: documents.get(u.uid) ?? 0,
    }));

    users.sort((a, b) => b.documents - a.documents);
    return NextResponse.json({ users });
  } catch (error) {
    console.error("[admin] chargement des inscrits", error);
    return reply(error instanceof AdminConfigError ? "config" : "server", 500);
  }
}