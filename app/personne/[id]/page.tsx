"use client";
import Link from "next/link";
import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { useDocuments, usePeople } from "@/data/hooks";
import { useConfirm } from "@/components/ConfirmSheet";
import { repo } from "@/data/repo";
import { buildViews, formatDate } from "@/lib/format";
import { nextReminderAt } from "@/domain";
import { useToday } from "@/lib/useToday";
import { Avatar, btnPrimary, DocCard, SectionTitle } from "@/components/ui";

function PersonContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const people = usePeople();
  const docs = useDocuments();
  const today = useToday();
  const { confirm, dialog } = useConfirm();
  if (!people || !docs || !today) return <p className="text-mute">Chargement…</p>;

  const person = people.find((p) => p.id === id);
  if (!person) return <p>Personne introuvable. <Link href="/famille" className="font-semibold text-brand">Retour</Link></p>;

  const views = buildViews(docs.filter((d) => d.personId === id), people, today);
  const upcoming = views
    .map((v) => ({ v, next: nextReminderAt(v.doc.type, v.doc.expiryDate, today) }))
    .filter((x) => x.next)
    .sort((a, b) => a.next!.localeCompare(b.next!))[0];

  return (
    <div>
      <Link href="/famille" className="inline-flex min-h-11 items-center font-semibold text-brand">‹ Famille</Link>
      <div className="mt-2 flex items-center gap-4">
        <Avatar person={person} size={72} />
        <div>
          <h1 className="font-display text-3xl leading-tight">{person.firstName}</h1>
          <p className="text-[13px] text-mute">{person.isChild ? "Enfant · " : ""}{views.length} document{views.length > 1 ? "s" : ""}</p>
        </div>
      </div>

      <SectionTitle>Documents</SectionTitle>
      <div className="flex flex-col gap-3">
        {views.length === 0 && <p className="text-mute">Aucun document pour le moment.</p>}
        {views.map((v) => (
          <div key={v.doc.id}>
            <DocCard v={v} showPerson={false} />
            <button
              type="button"
              onClick={async () => {
                const ok = await confirm({
                  title: `Supprimer ${v.label} ?`,
                  message: "Ce document sera supprimé définitivement.",
                });
                if (ok) repo.deleteDocument(v.doc.id);
              }}
              className="mt-1 min-h-11 px-1 text-[13px] font-semibold text-[#9A1F17]"
            >
              Supprimer ce document
            </button>
            {dialog}
          </div>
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

      <Link href={`/ajout?personId=${id}`} className={`${btnPrimary} mt-6`}>Ajouter un document</Link>
        <button
            type="button"
            onClick={async () => {
              const ok = await confirm({
                title: `Supprimer ${person.firstName} ?`,
                message: "Tous ses documents seront aussi supprimés. Cette action est définitive.",
                confirmLabel: "Supprimer la personne",
              });
              if (!ok) return;
              repo.deletePerson(id);
              router.push("/famille");
            }}
            className="mt-3 min-h-11 w-full text-sm font-semibold text-[#9A1F17]"
          >
            Supprimer cette personne
        </button>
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
