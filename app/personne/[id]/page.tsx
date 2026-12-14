"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MAX_FIRST_NAME } from "@/data/constants";
import { useDocuments, usePeople } from "@/data/hooks";
import type { Person } from "@/data/types";
import { useConfirm } from "@/components/ConfirmSheet";
import { IconButton, IconLink, PencilIcon, PlusIcon, TrashIcon } from "@/components/Icons";
import { repo } from "@/data/repo";
import { buildViews, formatDate } from "@/lib/format";
import { nextReminderAt } from "@/domain";
import { useToday } from "@/lib/useToday";
import { Avatar, btnOutline, btnPrimary, DocCard, SectionTitle } from "@/components/ui";

function EditPerson({ person, onDone }: { person: Person; onDone: () => void }) {
  const [name, setName] = useState(person.firstName);
  const [child, setChild] = useState(person.isChild);
  const valid = name.trim().length > 0;

  return (
    <form
      className="mt-4 flex flex-col gap-3 rounded-2xl bg-sand p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        repo.updatePerson(person.id, name, child);
        onDone();
      }}
    >
      <label htmlFor="pn" className="text-[13px] font-semibold uppercase tracking-wider text-mute">Prénom</label>
      <input
        id="pn" name="firstName" autoComplete="given-name" value={name} maxLength={MAX_FIRST_NAME}
        onChange={(e) => setName(e.target.value)}
        className="h-12 rounded-xl border-[1.5px] border-line bg-white px-3 text-base"
      />
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox" checked={child} onChange={(e) => setChild(e.target.checked)}
          className="h-5 w-5 accent-brand"
        />
        C&apos;est un enfant (mineur)
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={!valid} className={`${btnPrimary} flex-1`}>Enregistrer</button>
        <button type="button" onClick={onDone} className={`${btnOutline} flex-1`}>Annuler</button>
      </div>
    </form>
  );
}

function PersonContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const people = usePeople();
  const docs = useDocuments();
  const today = useToday();
  const { confirm, dialog } = useConfirm();
  const [editing, setEditing] = useState(false);
  if (!people || !docs || !today) return <p className="text-mute">Chargement…</p>;

  const person = people.find((p) => p.id === id);
  if (!person) return <p>Personne introuvable. <Link href="/famille" className="font-semibold text-brand">Retour</Link></p>;

  const views = buildViews(docs.filter((d) => d.personId === id), people, today);
  const upcoming = views
    .map((v) => ({ v, next: nextReminderAt(v.doc.type, v.doc.expiryDate, today) }))
    .filter((x) => x.next)
    .sort((a, b) => a.next!.localeCompare(b.next!))[0];

  async function removePerson() {
    const ok = await confirm({
      title: `Supprimer ${person!.firstName} ?`,
      message: "Tous ses documents seront aussi supprimés. Cette action est définitive.",
      confirmLabel: "Supprimer la personne",
    });
    if (!ok) return;
    repo.deletePerson(id);
    router.push("/famille");
  }

  return (
    <div>
      <Link href="/famille" className="inline-flex min-h-11 items-center font-semibold text-brand">‹ Famille</Link>

      <div className="mt-2 flex items-center gap-4">
        <Avatar person={person} size={72} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-3xl leading-tight">{person.firstName}</h1>
          <p className="text-[13px] text-mute">
            {person.isChild ? "Enfant · " : ""}{views.length} document{views.length > 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <IconButton label={editing ? "Fermer la modification" : "Modifier cette personne"} onClick={() => setEditing((v) => !v)}>
            <PencilIcon />
          </IconButton>
          <IconButton label="Supprimer cette personne" tone="danger" onClick={removePerson}>
            <TrashIcon />
          </IconButton>
        </div>
      </div>

      {editing && <EditPerson key={person.id} person={person} onDone={() => setEditing(false)} />}

      <SectionTitle>Documents</SectionTitle>
      <div className="flex flex-col gap-3">
        {views.length === 0 && <p className="text-mute">Aucun document pour le moment.</p>}
        {views.map((v) => (
          <DocCard
            key={v.doc.id}
            v={v}
            showPerson={false}
            actions={
              <>
                <IconLink label={`Modifier ${v.label}`} href={`/ajout?edit=${v.doc.id}`}>
                  <PencilIcon />
                </IconLink>
                <IconButton
                  label={`Supprimer ${v.label}`}
                  tone="danger"
                  onClick={async () => {
                    const ok = await confirm({
                      title: `Supprimer ${v.label} ?`,
                      message: "Ce document sera supprimé définitivement.",
                    });
                    if (ok) repo.deleteDocument(v.doc.id);
                  }}
                >
                  <TrashIcon />
                </IconButton>
              </>
            }
          />
        ))}
      </div>

      {upcoming && (
        <div className="mt-4 rounded-2xl bg-sand p-4">
          <div className="font-semibold">Prochain rappel</div>
          <div className="text-[13px] text-mute">
            <time dateTime={upcoming.next!}>{formatDate(upcoming.next!)}</time> · {upcoming.v.label}
          </div>
        </div>
      )}

      <Link href={`/ajout?personId=${id}`} className={`${btnPrimary} mt-6 gap-2`}>
        <PlusIcon /> Ajouter un document
      </Link>

      {dialog}
    </div>
  );
}

export default function PersonPage() {
  return (
    <Suspense fallback={<p className="text-mute">Chargement…</p>}>
      <PersonContent />
    </Suspense>
  );
}