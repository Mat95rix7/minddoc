import { connection } from "next/server";
import type { DocumentReference, QueryDocumentSnapshot } from "firebase-admin/firestore";
import {
  DOCUMENT_TYPES,
  buildReminderNotification,
  isValidISODate,
  nextReminderAfter,
  todayInTimeZone,
  type DocumentTypeId,
  type ISODate,
} from "@/domain";
import { AdminConfigError, getAdminServices } from "@/lib/server/firebaseAdmin";

const INVALID_TOKEN_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
  "messaging/invalid-argument",
]);

interface DueDocument {
  ref: DocumentReference;
  type: DocumentTypeId;
  expiryDate: ISODate;
  personId: string;
}

function isAuthorized(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  if (header.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < header.length; i++) {
    diff |= header.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

type DueDocumentData = Omit<DueDocument, "ref">;

function parseDueDocument(data: Record<string, unknown>, today: ISODate): DueDocumentData | null {
  const type = data.type;
  const expiryDate = data.expiryDate;
  const personId = data.personId;
  const reminder = data.nextReminderAt;
  if (
    typeof type !== "string" ||
    !Object.prototype.hasOwnProperty.call(DOCUMENT_TYPES, type) ||
    !isValidISODate(expiryDate) ||
    typeof personId !== "string" ||
    typeof reminder !== "string" ||
    reminder > today
  ) {
    return null;
  }
  return { type: type as DocumentTypeId, expiryDate, personId };
}

/**
 * Envoie les rappels du jour (fuseau REMINDER_TIMEZONE, Europe/Paris par défaut).
 * Appelé par Vercel Cron avec `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(request: Request) {
  await connection();

  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json(
      { error: "CRON_SECRET n'est pas configuré sur le serveur." },
      { status: 503 },
    );
  }
  if (!isAuthorized(request, secret)) {
    return Response.json({ error: "Non autorisé." }, { status: 401 });
  }

  const timeZone = process.env.REMINDER_TIMEZONE || "Europe/Paris";
  let today: ISODate;
  try {
    today = todayInTimeZone(timeZone);
  } catch {
    return Response.json({ error: `Fuseau horaire invalide : ${timeZone}` }, { status: 500 });
  }

  let admin;
  try {
    admin = getAdminServices();
  } catch (error) {
    const message = error instanceof AdminConfigError ? error.message : "Configuration Firebase Admin invalide.";
    console.error("[cron] rappels : configuration", error);
    return Response.json({ error: message }, { status: 503 });
  }
  const { db, messaging } = admin;

  try {
    const dueSnapshot = await db
      .collectionGroup("documents")
      .where("nextReminderAt", "<=", today)
      .get();

    // Regroupe les documents dus par famille (uid = families/{uid}).
    const byFamily = new Map<string, DueDocument[]>();
    for (const doc of dueSnapshot.docs as QueryDocumentSnapshot[]) {
      const familyId = doc.ref.parent.parent?.id;
      if (!familyId) continue;
      const data = doc.data() as Record<string, unknown>;
      const valid = parseDueDocument(data, today);
      if (!valid) continue;
      const dueDoc: DueDocument = { ...valid, ref: doc.ref };
      const list = byFamily.get(familyId);
      if (list) list.push(dueDoc);
      else byFamily.set(familyId, [dueDoc]);
    }

    let sent = 0;
    let failed = 0;
    let remindersUpdated = 0;
    let devicesRemoved = 0;

    let batch = db.batch();
    let batchCount = 0;
    const flushBatch = async () => {
      if (batchCount === 0) return;
      await batch.commit();
      batch = db.batch();
      batchCount = 0;
    };

    for (const [familyId, dueDocs] of byFamily) {
      const familyRef = db.collection("families").doc(familyId);
      const peopleSnapshot = await familyRef.collection("people").get();
      const names = new Map<string, string>();
      for (const person of peopleSnapshot.docs) {
        const firstName = person.get("firstName");
        if (typeof firstName === "string" && firstName.trim()) {
          names.set(person.id, firstName.trim());
        }
      }

      // Un document expiré depuis longtemps n'a plus intérêt à être annoncé, mais son
      // rappel doit tout de même avancer jusqu'à null.
      const notices = dueDocs
        .filter((doc) => doc.expiryDate >= today)
        .map((doc) => ({
          type: doc.type,
          personName: names.get(doc.personId),
          expiryDate: doc.expiryDate,
        }));

      if (notices.length > 0) {
        const devicesSnapshot = await familyRef.collection("devices").get();
        const devices: { token: string; ref: DocumentReference }[] = [];
        const seen = new Set<string>();
        for (const device of devicesSnapshot.docs) {
          const token = device.get("token");
          if (typeof token !== "string" || token.length < 20 || seen.has(token)) continue;
          seen.add(token);
          devices.push({ token, ref: device.ref });
        }

        if (devices.length > 0) {
          const payload = buildReminderNotification(notices, today);
          const removals: DocumentReference[] = [];

          for (let i = 0; i < devices.length; i += 500) {
            const chunk = devices.slice(i, i + 500);
            const result = await messaging.sendEachForMulticast({
              tokens: chunk.map((device) => device.token),
              data: {
                title: payload.title,
                body: payload.body,
                url: payload.url,
                tag: payload.tag,
              },
              webpush: {
                headers: { TTL: "86400", Urgency: "normal" },
              },
            });

            result.responses.forEach((response, index) => {
              if (response.success) {
                sent += 1;
                return;
              }
              failed += 1;
              const code = response.error?.code ?? "";
              if (INVALID_TOKEN_CODES.has(code)) {
                removals.push(chunk[index].ref);
              } else {
                console.warn("[cron] échec d'envoi FCM", code || response.error?.message);
              }
            });
          }

          for (const ref of removals) {
            batch.delete(ref);
            batchCount += 1;
            devicesRemoved += 1;
            if (batchCount >= 450) await flushBatch();
          }
        }
      }

      for (const doc of dueDocs) {
        batch.update(doc.ref, {
          nextReminderAt: nextReminderAfter(doc.type, doc.expiryDate, today),
        });
        batchCount += 1;
        remindersUpdated += 1;
        if (batchCount >= 450) await flushBatch();
      }
    }
    await flushBatch();

    return Response.json({
      ok: true,
      date: today,
      timeZone,
      families: byFamily.size,
      documents: remindersUpdated,
      sent,
      failed,
      devicesRemoved,
    });
  } catch (error) {
    console.error("[cron] rappels : échec", error);
    const detail = error instanceof Error ? error.message : "Erreur inconnue";
    return Response.json({ error: "Échec de l'envoi des rappels.", detail }, { status: 500 });
  }
}
