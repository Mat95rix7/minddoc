"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ChangeEvent } from "react";
import { repo } from "@/data/repo";
import { DataError } from "@/data/errors";
import { useAuth } from "@/components/AuthProvider";
import { useConfirm } from "@/components/ConfirmSheet";
import { Feedback, type FeedbackStatus } from "@/components/Feedback";
import { setDisplayName, useDisplayName } from "@/data/hooks";
import { downloadFile } from "@/lib/ics";
import {
  disablePush,
  enablePush,
  getPushStatus,
  sendTestNotification,
  type PushStatus,
} from "@/lib/push";
import { btnDanger, btnOutline, btnPrimary, SectionTitle } from "@/components/ui";

/* ---------- Styles et icônes ---------- */

const card = "overflow-hidden rounded-2xl bg-white shadow-[0_1px_0_#E4DED4] divide-y divide-[#EFEAE1]";
const row =
  "flex min-h-14 w-full items-center gap-3 px-4 text-left text-[15px] font-medium active:bg-sand/60 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40";
const help = "mt-2 px-1 text-[13px] leading-relaxed text-mute";

const ICONS = {
  download: "M12 3v12M7 10l5 5 5-5M4 20h16",
  upload: "M12 15V3M7 8l5-5 5 5M4 20h16",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  bell: "M6 9a6 6 0 1112 0c0 6 2.5 7 2.5 7h-17S6 15 6 9zM10 20a2 2 0 004 0",
  chart: "M3 3v18h18M7 15l4-4 3 3 5-6",
};

const Icon = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
    <path d={d} />
  </svg>
);

const Chevron = () => (
  <span aria-hidden="true" className="ml-auto text-xl leading-none text-mute">›</span>
);

function ActionRow({
  icon, label, ...props
}: { icon: string; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={row} {...props}>
      <span className="text-brand"><Icon d={icon} /></span>
      {label}
      <Chevron />
    </button>
  );
}

/* ---------- Profil ---------- */

function ProfileCard() {
  const { user, signOut } = useAuth();
  const { name, custom } = useDisplayName();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saved, setSaved] = useState<"idle" | "ok" | "error">("idle");

  if (!user) return null;

  const email = user.email ?? "Compte Google";
  const initial = (name || email).charAt(0).toUpperCase();

  const startEdit = () => {
    setDraft(custom);
    setSaved("idle");
    setEditing(true);
  };

  // Affichage immédiat : on n'attend pas le serveur, pour rester utilisable hors ligne.
  const save = () => {
    setSaved("ok");
    setEditing(false);
    setDisplayName(user.uid, draft).catch((error) => {
      console.error("[profil] enregistrement du nom", error);
      setSaved("error");
    });
  };

  return (
    <>
      <div className={card}>
        <div className="flex items-center gap-4 p-4">
          {user.photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-14 w-14 rounded-full ring-1 ring-black/5" />
          ) : (
            <span aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-full bg-brand/10 font-display text-xl text-brand">
              {initial}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xl leading-tight text-shadow-brand">{name || "Mon compte"}</p>
            <p className="truncate text-[13px] text-mute">{email}</p>
          </div>
          {!editing && (
            <button type="button" onClick={startEdit} className="min-h-11 shrink-0 cursor-pointer px-1 text-[13px] font-semibold text-brand">
              Modifier
            </button>
          )}
        </div>

        {editing && (
          <form
            className="p-4"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <label htmlFor="dn" className="text-[13px] font-semibold">Nom affiché</label>
            <input
              id="dn" name="displayName" autoComplete="name" aria-describedby="dn-help"
              value={draft} maxLength={60} autoFocus
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ex. Famille Martin"
              className="mt-2 h-12 w-full rounded-xl border-[1.5px] border-line bg-white px-3 text-base"
            />
            <p id="dn-help" className="mt-2 text-[13px] text-mute">
              Laissez vide pour reprendre le nom du compte Google.
            </p>
            <div className="mt-4 flex gap-3">
              <button type="button" onClick={() => setEditing(false)} className={btnOutline}>Annuler</button>
              <button type="submit" className={btnPrimary}>Enregistrer</button>
            </div>
          </form>
        )}

        <button type="button" className={`${row} justify-center bg-amber-100`} onClick={() => signOut()}>
          <span className="text-mute"><Icon d={ICONS.logout} /></span>
          Se déconnecter
        </button>
      </div>

      {saved !== "idle" && (
        <p
          role={saved === "error" ? "alert" : "status"}
          className={`mt-2 px-1 text-[13px] ${saved === "error" ? "font-medium text-[#9A1F17]" : "text-mute"}`}
        >
          {saved === "error"
            ? "Impossible d'enregistrer ce nom. Vérifiez votre connexion puis réessayez."
            : "Nom enregistré."}
        </p>
      )}
    </>
  );
}

/* ---------- Administration (propriétaire) ---------- */

function useIsAdmin() {
  const { user } = useAuth();
  const adminUid = process.env.NEXT_PUBLIC_ADMIN_UID;
  return !!user && !!adminUid && user.uid === adminUid;
}

function AdminSection() {
  const isAdmin = useIsAdmin();
  if (!isAdmin) return null;

  return (
    <section>
      <SectionTitle>Administration</SectionTitle>
      <div className={card}>
        <Link href="/settings/admin" className={row}>
          <span className="text-brand"><Icon d={ICONS.chart} /></span>
          Tableau de bord
          <Chevron />
        </Link>
      </div>
    </section>
  );
}

/* ---------- Notifications ---------- */

type PushUiStatus = PushStatus | "loading";

const PUSH: Record<PushUiStatus, { label: string; help: string }> = {
  loading: {
    label: "Vérification…",
    help: "Vérification des notifications sur cet appareil…",
  },
  enabled: {
    label: "Activées sur cet appareil",
    help: "Les rappels de documents seront envoyés sur cet appareil, même lorsque l'application est fermée.",
  },
  disabled: {
    label: "Désactivées",
    help: "Activez les notifications pour recevoir les rappels de documents sur cet appareil, même lorsque l'application est fermée.",
  },
  denied: {
    label: "Bloquées par le navigateur",
    help: "Les notifications sont bloquées pour MindDoc. Autorisez-les dans les réglages du navigateur (ou de l'application), puis revenez sur cette page.",
  },
  unsupported: {
    label: "Non prises en charge",
    help: "Ce navigateur ou cet appareil ne prend pas en charge les notifications push.",
  },
  install: {
    label: "À installer sur l'écran d'accueil",
    help: "Sur iPhone et iPad, ajoutez d'abord MindDoc à l'écran d'accueil (Partager > Sur l'écran d'accueil), puis ouvrez l'application depuis son icône pour activer les notifications.",
  },
  "not-configured": {
    label: "Non configurées",
    help: "Les notifications ne sont pas configurées dans cette version : NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID et NEXT_PUBLIC_FIREBASE_VAPID_KEY doivent être définies sur Vercel (environnement Production), puis l'application doit être redéployée.",
  },
  error: {
    label: "Erreur d'activation",
    help: "Impossible d'activer les notifications pour le moment. Vérifiez votre connexion puis réessayez.",
  },
};

const ACTIVATION_ERROR = "Impossible d'activer les notifications. Vérifiez votre connexion puis réessayez.";

const TOGGLE_FEEDBACK: Partial<Record<PushStatus, FeedbackStatus>> = {
  enabled: { kind: "success", text: "Notifications activées sur cet appareil." },
  disabled: { kind: "info", text: "Autorisation non accordée : notifications désactivées." },
  denied: { kind: "error", text: "Notifications bloquées. Autorisez-les dans les réglages du navigateur puis réessayez." },
  error: { kind: "error", text: ACTIVATION_ERROR },
};

function NotificationsSection() {
  const { user } = useAuth();
  const uid = user?.uid;
  const isAdmin = useIsAdmin();
  const [status, setStatus] = useState<PushUiStatus>("loading");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackStatus>(null);

  const enabled = status === "enabled";
  const canToggle = enabled || status === "disabled" || status === "error";
  const isOwner = process.env.NODE_ENV !== "production" || isAdmin;

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    getPushStatus(uid)
      .then((next) => {
        if (!cancelled) setStatus(next);
      })
      .catch((error) => {
        console.warn("[push] statut indisponible", error);
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  async function toggle() {
    if (!uid || busy || !canToggle) return;
    setBusy(true);
    setFeedback(null);
    try {
      if (enabled) {
        await disablePush(uid);
        setStatus("disabled");
        setFeedback({ kind: "success", text: "Notifications désactivées sur cet appareil." });
      } else {
        const next = await enablePush(uid);
        setStatus(next);
        setFeedback(TOGGLE_FEEDBACK[next] ?? null);
      }
    } catch (error) {
      console.warn("[push] changement impossible", error);
      setFeedback({
        kind: "error",
        text: enabled ? "Impossible de désactiver les notifications. Réessayez." : ACTIVATION_ERROR,
      });
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setFeedback(null);
    const ok = await sendTestNotification();
    setFeedback(
      ok
        ? { kind: "success", text: "Notification de test envoyée." }
        : { kind: "error", text: "Impossible d'afficher la notification de test sur cet appareil." },
    );
  }

  return (
    <section>
      <SectionTitle>Notifications</SectionTitle>
      <div className={card}>
        <button type="button" className={row} onClick={toggle} disabled={busy || !canToggle} aria-pressed={enabled}>
          <span className={enabled ? "text-brand" : "text-mute"}><Icon d={ICONS.bell} /></span>
          <span className="min-w-0 flex-1">
            <span className="block">Notifications</span>
            <span className="block text-[13px] font-normal text-mute">
              {busy ? "Mise à jour…" : PUSH[status].label}
            </span>
          </span>
          <span
            aria-hidden="true"
            className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${enabled ? "bg-brand" : "bg-[#D8D2C7]"}`}
          >
            <span className={`h-5 w-5 rounded-full bg-white shadow transition ${enabled ? "translate-x-[22px]" : "translate-x-0.5"}`} />
          </span>
        </button>
        {enabled && isOwner && (
          <ActionRow icon={ICONS.bell} label="Envoyer une notification de test" onClick={test} disabled={busy} />
        )}
      </div>
      <p className={help}>{PUSH[status].help}</p>
      <div className="mt-2">
        <Feedback status={feedback} onDismiss={() => setFeedback(null)} />
      </div>
    </section>
  );
}

/* ---------- Sauvegarde et suppression ---------- */

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const failure = (error: unknown, fallback: string) =>
  error instanceof DataError ? error.message : fallback;

function DataSection() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"export" | "import" | "clear" | null>(null);
  const [backupStatus, setBackupStatus] = useState<FeedbackStatus>(null);
  const [clearStatus, setClearStatus] = useState<FeedbackStatus>(null);
  const { confirm, dialog } = useConfirm();
  const disabled = busy !== null;

  async function onExport() {
    setBusy("export");
    setBackupStatus({ kind: "info", text: "Préparation de l'export…" });
    try {
      downloadFile("minddoc-sauvegarde.json", await repo.exportAll(), "application/json");
      setBackupStatus({ kind: "success", text: "Sauvegarde exportée." });
    } catch {
      setBackupStatus({ kind: "error", text: "Export impossible. Vérifiez votre connexion puis réessayez." });
    } finally {
      setBusy(null);
    }
  }

  async function onImport(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget; // à capturer avant tout await
    const file = input.files?.[0];
    if (!file) return;

    try {
      const ok = await confirm({
        title: "Importer cette sauvegarde ?",
        message: "Toutes les données actuelles seront remplacées par celles du fichier.",
        confirmLabel: "Remplacer",
      });
      if (!ok) return;

      setBusy("import");
      setClearStatus(null);
      setBackupStatus({ kind: "info", text: "Import en cours…" });
      const { people, documents } = await repo.importAll(await file.text());
      setBackupStatus({
        kind: "success",
        text: `Import réussi : ${plural(people, "personne")} et ${plural(documents, "document")}.`,
      });
    } catch (error) {
      setBackupStatus({
        kind: "error",
        text: failure(
          error,
          "L'import a échoué. Vos données existantes n'ont pas été supprimées ; réessayez quand la connexion est stable.",
        ),
      });
    } finally {
      setBusy(null);
      input.value = ""; // permet de rechoisir le même fichier
    }
  }

  async function onClear() {
    const ok = await confirm({
      title: "Tout supprimer ?",
      message: "Toutes les personnes et tous les documents seront supprimés définitivement.",
      confirmLabel: "Tout supprimer",
    });
    if (!ok) return;

    setBusy("clear");
    setBackupStatus(null);
    setClearStatus({ kind: "info", text: "Suppression en cours…" });
    try {
      await repo.clearAll();
      setClearStatus({ kind: "success", text: "Toutes les données ont été supprimées." });
    } catch (error) {
      setClearStatus({
        kind: "error",
        text: failure(error, "La suppression n'a pas pu être terminée. Vérifiez votre connexion puis réessayez."),
      });
    } finally {
      setBusy(null);
    }
  }

  return (
    <section>
      <SectionTitle>Sauvegarde</SectionTitle>
      <div className={card}>
        <ActionRow
          icon={ICONS.download}
          label={busy === "export" ? "Export en cours…" : "Exporter mes données"}
          disabled={disabled}
          onClick={onExport}
        />
        <ActionRow
          icon={ICONS.upload}
          label={busy === "import" ? "Import en cours…" : "Importer une sauvegarde"}
          disabled={disabled}
          onClick={() => fileRef.current?.click()}
        />
      </div>
      <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={onImport}
        aria-label="Fichier de sauvegarde" />
      <p className={help}>
        Vos données sont synchronisées et disponibles hors ligne. Un export (.json) sert de copie de secours.
      </p>
      <div className="mt-2">
        <Feedback status={backupStatus} onDismiss={() => setBackupStatus(null)} />
      </div>

      <div className="mt-8 flex justify-center">
        <button type="button" onClick={onClear} disabled={disabled} className={`${btnDanger} disabled:opacity-40`}>
          {busy === "clear" ? "Suppression en cours…" : "Tout supprimer"}
        </button>
      </div>
      <div className="mt-1">
        <Feedback status={clearStatus} onDismiss={() => setClearStatus(null)} />
      </div>

      {dialog}
    </section>
  );
}

/* ---------- Page ---------- */

export default function Settings() {
  const { user } = useAuth();

  return (
    <div>
      <h1 className="font-display text-3xl leading-tight">Réglages</h1>

      <div className="mt-5">
        {/* key : l'état du profil est réinitialisé si le compte change */}
        <ProfileCard key={user?.uid} />
      </div>

      <NotificationsSection />
      <AdminSection />
      <DataSection />

      <p className="mt-6 px-4 pb-4 text-center text-xs leading-relaxed text-mute">
        MindDoc ne stocke jamais les numéros de vos documents, seulement le type, la personne et les dates.
      </p>
    </div>
  );
}