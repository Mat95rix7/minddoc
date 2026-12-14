"use client";
import Link from "next/link";
import { parseISO } from "@/domain";
import { useDisplayName, useDocuments, usePeople } from "@/data/hooks";
import { repo } from "@/data/repo";
import { buildViews, formatIn } from "@/lib/format";
import { useToday } from "@/lib/useToday";
import { btnOutline, btnPrimary, DocCard, SectionTitle } from "@/components/ui";

const DATE_FMT = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
});

export default function Dashboard() {
  const { name } = useDisplayName();
  const people = usePeople();
  const docs = useDocuments();
  const today = useToday();
  if (!people || !docs || !today) return <p className="text-mute">Chargement…</p>;

  if (people.length === 0) {
    return (
      <div className="flex flex-col gap-4 pt-6">
        <h1 className="font-display text-3xl leading-tight">Bienvenue sur MindDoc</h1>
        <p className="text-mute">
          Suivez les dates d&apos;expiration des documents d&apos;identité de toute la famille et recevez des rappels bien avant qu&apos;il ne soit trop tard.
          Vos données sont synchronisées avec votre compte et restent accessibles hors ligne. Nous ne stockons jamais les numéros de documents.
        </p>
        <Link href="/famille" className={btnPrimary}>Ajouter une première personne</Link>
        <button type="button" onClick={() => repo.seedDemo()} className={btnOutline}>Essayer avec des données de démo</button>
      </div>
    );
  }

  const firstName = (name.includes("@") ? name.split("@")[0] : name).split(" ")[0];
  const views = buildViews(docs, people, today);
  const attention = views.filter((v) => v.status !== "valid");
  const fine = views.filter((v) => v.status === "valid");
  const first = attention[0];

  return (
    <div>
      <p className="text-[13px] capitalize text-mute">{DATE_FMT.format(parseISO(today))}</p>
      <h1 className="font-display text-3xl leading-tight">Bonjour{firstName ? ` ${firstName}` : ""}</h1>

      <section className="mt-5 rounded-3xl bg-brand p-5 text-white">
        <p className="font-display text-[22px] leading-tight">
          {attention.length === 0
            ? views.length === 0 ? "Aucun document pour l'instant" : "Tout est à jour"
            : `${attention.length} document${attention.length > 1 ? "s" : ""} demande${attention.length > 1 ? "nt" : ""} votre attention`}
        </p>
        <p className="mt-2 text-sm text-[#D7EDE8]">
          {first
            ? `Prochaine échéance : ${first.label}${first.person ? ` de ${first.person.firstName}` : ""}, ${formatIn(first.daysLeft)}.`
            : "Ajoutez un document pour démarrer le suivi."}
        </p>
      </section>

      {attention.length > 0 && (
        <>
          <SectionTitle>À surveiller</SectionTitle>
          <div className="flex flex-col gap-3">
            {attention.map((v) => <DocCard key={v.doc.id} v={v} href={`/personne/${v.doc.personId}`} />)}
          </div>
        </>
      )}
      {fine.length > 0 && (
        <>
          <SectionTitle>Tout va bien</SectionTitle>
          <div className="flex flex-col gap-3">
            {fine.map((v) => <DocCard key={v.doc.id} v={v} href={`/personne/${v.doc.personId}`} />)}
          </div>
        </>
      )}

      <Link href="/document/new" className={`${btnPrimary} mt-6`}>Ajouter un document</Link>
    </div>
  );
}