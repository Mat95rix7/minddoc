"use client";
import { useRef, useState } from "react";
import { repo } from "@/data/repo";
import { useAuth } from "@/components/AuthProvider";
import { setLocalDisplayName, useDisplayName } from "@/data/hooks";
import { downloadFile } from "@/lib/ics";
import { btnOutline, SectionTitle } from "@/components/ui";

function NameForm({ uid, initial }: { uid: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(false);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => { e.preventDefault(); setLocalDisplayName(uid, value); setSaved(true); }}
    >
      <label htmlFor="dn" className="text-sm font-semibold">Nom affiché</label>
      <input id="dn" value={value} maxLength={60} onChange={(e) => { setValue(e.target.value); setSaved(false); }}
        placeholder="Ex. Famille Martin" className="h-12 rounded-xl border-[1.5px] border-line bg-white px-3 text-base" />
      <p className="text-[13px] text-mute">
        Enregistré uniquement sur cet appareil. Laissez vide pour reprendre le nom du compte Google.
      </p>
      <button type="submit" className={btnOutline}>Enregistrer le nom</button>
      <p role="status" className="text-sm text-mute">{saved ? "Nom enregistré." : ""}</p>
    </form>
  );
}

export default function Settings() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const { user, signOut } = useAuth();
  const { custom } = useDisplayName();

  async function onImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm("Remplacer toutes les données actuelles par ce fichier ?")) return;
    try {
      await repo.importAll(await file.text());
      setMsg("Import réussi.");
    } catch {
      setMsg("Fichier invalide : import annulé.");
    }
    e.target.value = "";
  }

  return (
    <div>
      <h1 className="font-display text-3xl">Réglages</h1>

      <SectionTitle>Compte</SectionTitle>
      <p className="mb-3 text-[13px] text-mute">Connecté : {user?.email ?? "compte Google"}</p>
      {user && <NameForm uid={user.uid} initial={custom} />}
      <button className={`${btnOutline} mt-3`} onClick={() => signOut()}>Se déconnecter</button>

      <SectionTitle>Sauvegarde</SectionTitle>
      <p className="mb-3 text-[13px] text-mute">
        Vos données sont synchronisées avec votre compte et disponibles hors ligne. Exportez-les de temps en temps pour garder une copie.
      </p>
      <div className="flex flex-col gap-3">
        <button className={btnOutline} onClick={async () => downloadFile("papiers-sauvegarde.json", await repo.exportAll(), "application/json")}>
          Exporter mes données (.json)
        </button>
        <button className={btnOutline} onClick={() => fileRef.current?.click()}>Importer une sauvegarde</button>
        <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={onImport} aria-label="Fichier de sauvegarde" />
      </div>
      <p role="status" className="mt-2 text-sm text-mute">{msg}</p>

      <SectionTitle>Confidentialité</SectionTitle>
      <p className="text-[13px] text-mute">Papiers ne stocke jamais les numéros de vos documents, seulement le type, la personne et les dates.</p>

      <SectionTitle>Zone sensible</SectionTitle>
      <button
        onClick={async () => { if (confirm("Supprimer définitivement toutes les données ?")) { await repo.clearAll(); setMsg("Données supprimées."); } }}
        className="min-h-11 text-sm font-semibold text-[#9A1F17]"
      >
        Tout supprimer
      </button>
    </div>
  );
}