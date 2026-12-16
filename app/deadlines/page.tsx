"use client";
import { computeReminderDates } from "@/domain";
import { useDocuments, usePeople } from "@/data/hooks";
import { buildViews, formatDate, type DocView } from "@/lib/format";
import { buildICS, downloadFile, type IcsEvent } from "@/lib/ics";
import { useToday } from "@/lib/useToday";
import { DocCard, SectionTitle } from "@/components/ui";

const MONTH_FMT = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

const ICON_CALENDAR =
  "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z";

export default function Echeances() {
  const docs = useDocuments();
  const people = usePeople();
  const today = useToday();
  if (!docs || !people || !today) return <p className="text-mute">Chargement…</p>;

  const views = buildViews(docs, people, today).sort((a, b) =>
    a.doc.expiryDate.localeCompare(b.doc.expiryDate),
  );

  // Clé de groupe : "expired" ou "YYYY-MM"
  const groups = new Map<string, DocView[]>();
  for (const v of views) {
    const key = v.daysLeft < 0 ? "expired" : v.doc.expiryDate.slice(0, 7);
    groups.set(key, [...(groups.get(key) ?? []), v]);
  }

  function exportCalendar() {
    const events: IcsEvent[] = views.flatMap((v) =>
      computeReminderDates(v.doc.type, v.doc.expiryDate)
        .filter((date) => date >= today!)
        .map((date) => ({
          uid: `${v.doc.id}-${date}`,
          date,
          title: `${v.label}${v.person ? ` de ${v.person.firstName}` : ""} : à renouveler`,
          description: `Expire le ${formatDate(v.doc.expiryDate)}. Pensez aux délais de renouvellement.`,
        })),
    );
    downloadFile("minddoc-rappels.ics", buildICS(events), "text/calendar");
  }

  return (
    <div>
      <h1 className="font-display text-3xl leading-tight">Échéances</h1>

      {views.length === 0 && <p className="mt-5 text-mute">Aucun document pour l&apos;instant.</p>}

      {[...groups].map(([key, items]) => (
        <section key={key}>
          <SectionTitle>
            {key === "expired" ? "Expirés" : MONTH_FMT.format(new Date(`${key}-01T00:00:00Z`))}
          </SectionTitle>
          <div className="flex flex-col gap-3">
            {items.map((v) => (
              <DocCard key={v.doc.id} v={v} href={`/personne/${v.doc.personId}`} />
            ))}
          </div>
        </section>
      ))}

      {views.length > 0 && (
        <div className="mt-8">
          <button
            type="button"
            onClick={exportCalendar}
            className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-white px-4 text-left shadow-[0_1px_0_#E4DED4] active:bg-sand/60"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-brand">
              <path d={ICON_CALENDAR} />
            </svg>
            <span className="text-[15px] font-medium">Ajouter à mon agenda</span>
            <span aria-hidden="true" className="ml-auto text-xl leading-none text-mute">›</span>
          </button>
          <p className="mt-2 px-1 text-[13px] text-mute">
            Fichier .ics pour Google Agenda, Apple Calendrier ou Outlook : les rappels sonnent même si vous n&apos;ouvrez jamais l&apos;app.
          </p>
        </div>
      )}
    </div>
  );
}