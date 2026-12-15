"use client";
import { useRef, useState } from "react";
import { repo } from "@/data/repo";
import { DataError } from "@/data/errors";
import { useAuth } from "@/components/AuthProvider";
import { useConfirm } from "@/components/ConfirmSheet";
import { Feedback, type FeedbackStatus } from "@/components/Feedback";
import { setDisplayName, useDisplayName } from "@/data/hooks";
import { downloadFile } from "@/lib/ics";
import { btnOutline, btnPrimary, SectionTitle } from "@/components/ui";

const card = "overflow-hidden rounded-2xl bg-white shadow-[0_1px_0_#E4DED4] divide-y divide-[#EFEAE1]";
const row = "flex min-h-14 w-full items-center gap-3 px-4 text-left active:bg-sand/60 disabled:opacity-40";

const Icon = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
    <path d={d} />
  </svg>
);

const ICON_DOWNLOAD = "M12 3v12M7 10l5 5 5-5M4 20h16";
const ICON_UPLOAD = "M12 15V3M7 8l5-5 5 5M4 20h16";
const ICON_LOGOUT = "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9";

const Chevron = () => (
  <span aria-hidden="true" className="ml-auto shrink-0 text-xl leading-none text-mute">›</span>
);

function ProfileCard({
  uid, name, custom, email, photoURL, onSignOut,
}: {
  uid: string; name: string; custom: string; email: string; photoURL?: string | null; onSignOut: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saved, setSaved] = useState<"idle" | "ok" | "error">("idle");
  const initial = (name || email || "?").charAt(0).toUpperCase();

  const startEdit = () => {
    setDraft(custom);
    setSaved("idle");
    setEditing(true);
  };

  return (
    <>
      <div className={card}>
        <div className="flex items-center gap-4 p-4">
          {photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoURL} alt="" referrerPolicy="no-referrer" className="h-14 w-14 rounded-full ring-1 ring-black/5" />
          ) : (
            <span aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-full bg-brand/10 font-display text-xl text-brand">
              {initial}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xl leading-tight">{name || "Mon compte"}</p>
            <p className="truncate text-[13px] text-mute">{email}</p>
          </div>
          {!editing && (
            <button type="button" onClick={startEdit} className="min-h-11 shrink-0 px-1 text-[13px] font-semibold text-brand">
              Modifier
            </button>
          )}
        </div>

        {editing && (
          <form
            className="p-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSaved("ok");
              setEditing(false);
              setDisplayName(uid, draft).catch((error) => {
                console.error("[profil] enregistrement du nom", error);
                setSaved("error");
              });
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

        <button type="button" className={`${row} text-[15px] font-medium`} onClick={onSignOut}>
          <span className="text-mute"><Icon d={ICON_LOGOUT} /></span>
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

const failure = (error: unknown, fallback: string) =>
  error instanceof DataError ? error.message : fallback;

export default function Settings() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [backupStatus, setBackupStatus] = useState<FeedbackStatus>(null);
  const [clearStatus, setClearStatus] = useState<FeedbackStatus>(null);
  const [busy, setBusy] = useState<"export" | "import" | "clear" | null>(null);
  const { user, signOut } = useAuth();
  const { name, custom } = useDisplayName();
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

  async function onImport(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget; // à capturer avant tout await
    const file = input.files?.[0];
    if (!file) return;
    const ok = await confirm({
      title: "Importer cette sauvegarde ?",
      message: "Toutes les données actuelles seront remplacées par celles du fichier.",
      confirmLabel: "Remplacer",
    });
    if (!ok) {
      input.value = "";
      return;
    }

    setBusy("import");
    setClearStatus(null);
    setBackupStatus({ kind: "info", text: "Import en cours…" });
    try {
      const result = await repo.importAll(await file.text());
      const people = `personne${result.people === 1 ? "" : "s"}`;
      const documents = `document${result.documents === 1 ? "" : "s"}`;
      setBackupStatus({
        kind: "success",
        text: `Import réussi : ${result.people} ${people} et ${result.documents} ${documents}.`,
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
      input.value = "";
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
    <div>
      <h1 className="font-display text-3xl leading-tight">Réglages</h1>

      <div className="mt-5">
        {user && (
          <ProfileCard
            key={user.uid}
            uid={user.uid}
            name={name}
            custom={custom}
            email={user.email ?? "Compte Google"}
            photoURL={user.photoURL}
            onSignOut={() => signOut()}
          />
        )}
      </div>

      <SectionTitle>Sauvegarde</SectionTitle>
      <div className={card}>
        <button type="button" className={row} disabled={disabled} onClick={onExport}>
          <span className="text-brand"><Icon d={ICON_DOWNLOAD} /></span>
          <span className="text-[15px] font-medium">
            {busy === "export" ? "Export en cours…" : "Exporter mes données"}
          </span>
          <Chevron />
        </button>
        <button type="button" className={row} disabled={disabled} onClick={() => fileRef.current?.click()}>
          <span className="text-brand"><Icon d={ICON_UPLOAD} /></span>
          <span className="text-[15px] font-medium">
            {busy === "import" ? "Import en cours…" : "Importer une sauvegarde"}
          </span>
          <Chevron />
        </button>
      </div>
      <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={onImport}
        aria-label="Fichier de sauvegarde" />
      <p className="mt-2 px-1 text-[13px] text-mute">
        Vos données sont synchronisées et disponibles hors ligne. Un export (.json) sert de copie de secours.
      </p>
      <div className="mt-2">
        <Feedback status={backupStatus} onDismiss={() => setBackupStatus(null)} />
      </div>

      <div className="mt-8 flex justify-center">
        <button
          type="button"
          onClick={onClear}
          disabled={disabled}
          className="min-h-11 px-4 text-sm font-semibold text-[#9A1F17] disabled:opacity-40"
        >
          {busy === "clear" ? "Suppression en cours…" : "Tout supprimer"}
        </button>
      </div>
      <div className="mt-1">
        <Feedback status={clearStatus} onDismiss={() => setClearStatus(null)} />
      </div>

      <p className="mt-6 px-4 pb-4 text-center text-xs leading-relaxed text-mute">
        MindDoc ne stocke jamais les numéros de vos documents, seulement le type, la personne et les dates.
      </p>

      {dialog}
    </div>
  );
}