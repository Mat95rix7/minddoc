"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  computeReminderDates, DOCUMENT_TYPE_LIST, isValidISODate, suggestExpiry,
  type DocumentTypeId, type ISODate,
} from "@/domain";
import { usePeople } from "@/data/hooks";
import type { IdDocument } from "@/data/types";
import { repo } from "@/data/repo";
import { formatDate } from "@/lib/format";
import { useToday } from "@/lib/useToday";
import { Feedback } from "@/components/Feedback";
import { useConfirm } from "@/components/ConfirmSheet";
import { TrashIcon } from "@/components/Icons";
import { btnPrimary, SectionTitle, Select } from "@/components/ui";

const input = "h-12 w-full rounded-xl border-[1.5px] border-line bg-white px-3 text-base";

export function DocumentForm({
  initialPerson,
  editing,
}: {
  initialPerson: string | null;
  editing?: IdDocument;
}) {
  const router = useRouter();
  const people = usePeople();
  const today = useToday();
  const { confirm, dialog } = useConfirm();
  const [type, setType] = useState<DocumentTypeId>(editing?.type ?? "passport");
  const [chosen, setChosen] = useState<string | null>(editing?.personId ?? initialPerson);
  const [issue, setIssue] = useState<ISODate>(editing?.issueDate ?? "");
  const [expiry, setExpiry] = useState<ISODate>(editing?.expiryDate ?? "");
  const [manual, setManual] = useState(!!editing); // en modification, on ne réécrase pas l'expiration
  const [formError, setFormError] = useState<string | null>(null);
  const lastSubmit = useRef(0);

  if (!people || !today) return <p className="text-mute">Chargement…</p>;
  if (people.length === 0) {
    return (
      <p>
        Ajoutez d&apos;abord une personne dans{" "}
        <Link href="/famille" className="font-semibold text-brand">Famille</Link>.
      </p>
    );
  }

  // `chosen` peut venir de l'URL ou d'un ancien état : on ne l'accepte que s'il existe encore.
  const personId = chosen && people.some((p) => p.id === chosen) ? chosen : people[0].id;
  const person = people.find((p) => p.id === personId);

  // Pré-remplit la date d'expiration tant que l'utilisateur ne l'a pas saisie lui-même.
  function suggest(t: DocumentTypeId, i: ISODate, isChild: boolean) {
    if (manual || !i) return;
    const s = suggestExpiry(t, i, isChild);
    if (s) setExpiry(s);
  }

  const reminders = expiry ? computeReminderDates(type, expiry).filter((d) => d >= today) : [];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const now = Date.now();
    if (now - lastSubmit.current < 1500) return;
    if (!isValidISODate(expiry)) {
      setFormError("Choisissez une date d'expiration valide.");
      return;
    }
    if (issue !== "" && !isValidISODate(issue)) {
      setFormError("La date d'émission n'est pas valide.");
      return;
    }
    if (issue !== "" && issue > expiry) {
      setFormError("La date d'émission doit précéder la date d'expiration.");
      return;
    }
    lastSubmit.current = now;
    setFormError(null);
    repo.saveDocument({
      id: editing?.id, // undefined à l'ajout : un nouvel identifiant est généré
      personId,
      type,
      issueDate: issue || undefined,
      expiryDate: expiry,
    });

    // Next conserve les pages montées (et leur état) : on remet le formulaire à zéro après l'envoi,
    // sinon d'anciennes dates réapparaissent au prochain ajout et peuvent créer un doublon.
    setType("passport");
    setChosen(null);
    setIssue("");
    setExpiry("");
    setManual(false);
    router.push(`/personne/${personId}`);
  }

  async function removeDocument() {
    if (!editing) return;
    const label = DOCUMENT_TYPE_LIST.find((t) => t.id === editing.type)?.label ?? "ce document";
    const ok = await confirm({
      title: `Supprimer ${label} ?`,
      message: "Ce document sera supprimé définitivement.",
      confirmLabel: "Supprimer le document",
    });
    if (!ok) return;
    // On navigue d'abord, sinon la page affiche un instant « Document introuvable ».
    router.push(`/personne/${editing.personId}`);
    repo.deleteDocument(editing.id);
  }

  return (
    <>
      <form onSubmit={submit} className="flex flex-col">
        <Link
          href={editing ? `/personne/${editing.personId}` : "/"}
          className="inline-flex min-h-11 items-center font-semibold text-brand"
        >
          ‹ Annuler
        </Link>
        <h1 className="mt-1 font-display text-3xl">
          {editing ? "Modifier le document" : "Nouveau document"}
        </h1>

        <SectionTitle>Type</SectionTitle>
        <Select
          id="doc-type"
          label="Type de document"
          value={type}
          onChange={(v) => {
            const t = v as DocumentTypeId;
            setType(t);
            setFormError(null);
            suggest(t, issue, !!person?.isChild);
          }}
        >
          {DOCUMENT_TYPE_LIST.map((t) => (
            <option key={t.id} value={t.id}>{t.label}</option>
          ))}
        </Select>

        <SectionTitle>Pour qui</SectionTitle>
        <Select
          id="doc-person"
          label="Personne concernée"
          value={personId}
          onChange={(pid) => {
            setChosen(pid);
            setFormError(null);
            suggest(type, issue, !!people.find((p) => p.id === pid)?.isChild);
          }}
        >
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.firstName}{p.isChild ? " (enfant)" : ""}
            </option>
          ))}
        </Select>

        <SectionTitle>Date d&apos;émission (facultatif)</SectionTitle>
        <input
          id="issue-date" name="issueDate" type="date" autoComplete="off" aria-label="Date d'émission"
          className={input} value={issue}
          onChange={(e) => {
            setIssue(e.target.value);
            setFormError(null);
            suggest(type, e.target.value, !!person?.isChild);
          }}
        />

        <SectionTitle>Date d&apos;expiration</SectionTitle>
        <input
          id="expiry-date" name="expiryDate" type="date" autoComplete="off" required
          aria-label="Date d'expiration" aria-describedby="expiry-help" className={input} value={expiry}
          onChange={(e) => { setExpiry(e.target.value); setManual(true); setFormError(null); }}
        />
        <p id="expiry-help" className="mt-1 text-xs text-mute">
          Pré-remplie à partir de l&apos;émission à titre indicatif : vérifiez-la sur le document.
        </p>

        {reminders.length > 0 && (
          <div className="mt-5 rounded-2xl bg-sand p-4">
            <div className="font-semibold">Rappels prévus</div>
            <ul className="mt-1 text-[13px] leading-7 text-mute">
              {reminders.map((d) => <li key={d}>{formatDate(d)}</li>)}
            </ul>
          </div>
        )}

        <p className="mt-4 text-[13px] text-mute">Nous ne stockons jamais le numéro du document.</p>
        {formError && (
          <div className="mt-4">
            <Feedback status={{ kind: "error", text: formError }} />
          </div>
        )}
        <button type="submit" disabled={!expiry} className={`${btnPrimary} mt-4`}>
          {editing ? "Enregistrer les modifications" : "Enregistrer"}
        </button>

        {/* Suppression : uniquement en modification, tout en bas */}
        {editing && (
          <div className="mt-6 border-t border-black/10 pt-3">
            <button
              type="button"
              onClick={removeDocument}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-red-600 text-[15px] font-semibold text-white active:bg-red-700"
            >
              <TrashIcon />
              Supprimer ce document
            </button>
          </div>
        )}
      </form>

      {dialog}
    </>
  );
}