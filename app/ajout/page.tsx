"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  computeReminderDates, DOCUMENT_TYPE_LIST, suggestExpiry, todayISO,
  type DocumentTypeId, type ISODate,
} from "@/domain";
import { usePeople } from "@/data/hooks";
import { repo } from "@/data/repo";
import { formatDate } from "@/lib/format";
import { btnPrimary, SectionTitle } from "@/components/ui";

const chip = (on: boolean) =>
  `min-h-11 rounded-full border-[1.5px] px-4 text-sm font-semibold ${on ? "border-brand bg-brand text-white" : "border-line bg-white text-ink"}`;
const input = "h-12 w-full rounded-xl border-[1.5px] border-line bg-white px-3 text-base";

function Form() {
  const router = useRouter();
  const params = useSearchParams();
  const people = usePeople();
  const [type, setType] = useState<DocumentTypeId>("passport");
  const [chosen, setChosen] = useState<string | null>(params.get("personId"));
  const [issue, setIssue] = useState<ISODate>("");
  const [expiry, setExpiry] = useState<ISODate>("");
  const [manual, setManual] = useState(false);

  if (!people) return <p className="text-mute">Chargement…</p>;
  if (people.length === 0) {
    return <p>Ajoutez d&apos;abord une personne dans <Link href="/famille" className="font-semibold text-brand">Famille</Link>.</p>;
  }

  const personId = chosen ?? people[0].id;
  const person = people.find((p) => p.id === personId);

  // Pré-remplit la date d'expiration tant que l'utilisateur ne l'a pas saisie lui-même.
  function suggest(t: DocumentTypeId, i: ISODate, isChild: boolean) {
    if (manual || !i) return;
    const s = suggestExpiry(t, i, isChild);
    if (s) setExpiry(s);
  }

  const today = todayISO();
  const reminders = expiry ? computeReminderDates(type, expiry).filter((d) => d >= today) : [];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    repo.saveDocument({ personId, type, issueDate: issue || undefined, expiryDate: expiry });
    router.push(`/personne/${personId}`);
  }

  return (
    <form onSubmit={submit} className="flex flex-col">
      <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-brand">‹ Annuler</Link>
      <h1 className="mt-1 font-display text-3xl">Nouveau document</h1>

      <SectionTitle>Type</SectionTitle>
      <div className="flex flex-wrap gap-2">
        {DOCUMENT_TYPE_LIST.map((t) => (
          <button key={t.id} type="button" aria-pressed={type === t.id} className={chip(type === t.id)}
            onClick={() => { setType(t.id); suggest(t.id, issue, !!person?.isChild); }}>
            {t.label}
          </button>
        ))}
      </div>

      <SectionTitle>Pour qui</SectionTitle>
      <div className="flex flex-wrap gap-2">
        {people.map((p) => (
          <button key={p.id} type="button" aria-pressed={personId === p.id} className={chip(personId === p.id)}
            onClick={() => { setChosen(p.id); suggest(type, issue, p.isChild); }}>
            {p.firstName}
          </button>
        ))}
      </div>

      <SectionTitle>Date d&apos;émission (facultatif)</SectionTitle>
      <input type="date" aria-label="Date d'émission" className={input} value={issue}
        onChange={(e) => { setIssue(e.target.value); suggest(type, e.target.value, !!person?.isChild); }} />

      <SectionTitle>Date d&apos;expiration</SectionTitle>
      <input type="date" required aria-label="Date d'expiration" className={input} value={expiry}
        onChange={(e) => { setExpiry(e.target.value); setManual(true); }} />
      <p className="mt-1 text-xs text-mute">Pré-remplie à partir de l&apos;émission à titre indicatif : vérifiez-la sur le document.</p>

      {reminders.length > 0 && (
        <div className="mt-5 rounded-2xl bg-sand p-4">
          <div className="font-semibold">Rappels prévus</div>
          <ul className="mt-1 text-[13px] leading-7 text-mute">
            {reminders.map((d) => <li key={d}>{formatDate(d)}</li>)}
          </ul>
        </div>
      )}

      <p className="mt-4 text-[13px] text-mute">Nous ne stockons jamais le numéro du document.</p>
      <button type="submit" disabled={!expiry} className={`${btnPrimary} mt-4`}>Enregistrer</button>
    </form>
  );
}

export default function AddDocument() {
  return <Suspense fallback={<p className="text-mute">Chargement…</p>}><Form /></Suspense>;
}
