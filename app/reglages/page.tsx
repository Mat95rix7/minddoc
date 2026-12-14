"use client";
import { useRef, useState } from "react";
import { repo } from "@/data/repo";
import { DataError } from "@/data/errors";
import { useAuth } from "@/components/AuthProvider";
import { useConfirm } from "@/components/ConfirmSheet";
import { Feedback, type FeedbackStatus } from "@/components/Feedback";
import { setDisplayName, useDisplayName } from "@/data/hooks";
import { downloadFile } from "@/lib/ics";
import { btnOutline, SectionTitle } from "@/components/ui";

function NameForm({ uid, initial }: { uid: string; initial: string }) {
  const [draft, setDraft] = useState<string | null>(null); // null = pas encore modifié
  const [saved, setSaved] = useState<"idle" | "ok" | "error">("idle");
  const value = draft ?? initial;
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        setSaved("ok");
        setDraft(null);
        setDisplayName(uid, value).catch((error) => {
          console.error("[profil] enregistrement du nom", error);
          setSaved("error");
        });
      }}
    >
      <label htmlFor="dn" className="text-sm font-semibold">Nom affiché</label>
      <input id="dn" name="displayName" autoComplete="name" aria-describedby="dn-help" value={value} maxLength={60}
        onChange={(e) => { setDraft(e.target.value); setSaved("idle"); }}
        placeholder="Ex. Famille Martin" className="h-12 rounded-xl border-[1.5px] border-line bg-white px-3 text-base" />
      <p id="dn-help" className="text-[13px] text-mute">
        Synchronisé sur tous vos appareils. Laissez vide pour reprendre le nom du compte Google.
      </p>
      <button type="submit" className={btnOutline}>Enregistrer le nom</button>
      {saved !== "idle" && (
        <p role={saved === "error" ? "alert" : "status"}
          className={`text-sm ${saved === "error" ? "font-medium text-[#9A1F17]" : "text-mute"}`}>
          {saved === "error"
            ? "Impossible d'enregistrer ce nom. Vérifiez votre connexion puis réessayez."
            : "Nom enregistré."}
        </p>
      )}
    </form>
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
  const { custom } = useDisplayName();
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
      <h1 className="font-display text-3xl">Réglages</h1>

      <SectionTitle>Compte</SectionTitle>
      <p className="mb-3 text-[13px] text-mute">Connecté : {user?.email ?? "compte Google"}</p>
      {user && <NameForm key={user.uid} uid={user.uid} initial={custom} />}
      <button type="button" className={`${btnOutline} mt-3`} onClick={() => signOut()}>Se déconnecter</button>

      <SectionTitle>Sauvegarde</SectionTitle>
      <p className="mb-3 text-[13px] text-mute">
        Vos données sont synchronisées avec votre compte et disponibles hors ligne. Exportez-les de temps en temps pour garder une copie.
      </p>
      <div className="flex flex-col gap-3">
        <button type="button" className={`${btnOutline} disabled:opacity-40`} disabled={disabled} onClick={onExport}>
          {busy === "export" ? "Export en cours…" : "Exporter mes données (.json)"}
        </button>
        <button type="button" className={`${btnOutline} disabled:opacity-40`} disabled={disabled}
          onClick={() => fileRef.current?.click()}>
          {busy === "import" ? "Import en cours…" : "Importer une sauvegarde"}
        </button>
        <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={onImport}
          aria-label="Fichier de sauvegarde" />
      </div>
      <div className="mt-2">
        <Feedback status={backupStatus} onDismiss={() => setBackupStatus(null)} />
      </div>

      <SectionTitle>Confidentialité</SectionTitle>
      <p className="text-[13px] text-mute">MindDoc ne stocke jamais les numéros de vos documents, seulement le type, la personne et les dates.</p>

      <SectionTitle>Zone sensible</SectionTitle>
      <button
        type="button"
        onClick={onClear}
        disabled={disabled}
        className="min-h-11 text-sm font-semibold text-[#9A1F17] disabled:opacity-40"
      >
        {busy === "clear" ? "Suppression en cours…" : "Tout supprimer"}
      </button>
      <div className="mt-2">
        <Feedback status={clearStatus} onDismiss={() => setClearStatus(null)} />
      </div>

      {dialog}
    </div>
  );
}