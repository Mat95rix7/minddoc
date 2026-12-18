import { NextResponse } from "next/server";
import { getAuth } from "firebase-admin/auth";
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

    const count = async (userId: string, collection: string) =>
      (await db.collection(USERS_COLLECTION).doc(userId).collection(collection).count().get()).data().count;

    // Liste tous les comptes (1000 par page).
    const accounts = [];
    let pageToken: string | undefined;
    do {
      const page = await auth.listUsers(1000, pageToken);
      accounts.push(...page.users);
      pageToken = page.pageToken;
    } while (pageToken);
    
    const users: AdminUser[] = await Promise.all(
      accounts.map(async (u) => ({
        uid: u.uid,
        email: u.email ?? null,
        name: u.displayName ?? null,
        createdAt: u.metadata.creationTime,
        lastSignIn: u.metadata.lastSignInTime || null,
        people: await count(u.uid, PEOPLE_COLLECTION),
        documents: await count(u.uid, DOCUMENTS_COLLECTION),
      })),
    );

    users.sort((a, b) => b.documents - a.documents);
    return NextResponse.json({ users });
  } catch (error) {
    console.error("[admin] chargement des inscrits", error);
    return reply(error instanceof AdminConfigError ? "config" : "server", 500);
  }
}