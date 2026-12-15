"use client";
import { computeReminderDates, daysBetween } from "@/domain";
import { useDocuments, usePeople } from "@/data/hooks";
import { buildViews, formatDate, formatIn, STATUS_STYLE } from "@/lib/format";
import { buildICS, downloadFile, type IcsEvent } from "@/lib/ics";
import { useToday } from "@/lib/useToday";
import { btnOutline, SectionTitle } from "@/components/ui";

export default function Reminders() {
  const people = usePeople();
  const docs = useDocuments();
  const today = useToday();
  if (!people || !docs || !today) return <p className="text-mute">Chargement…</p>;

  const views = buildViews(docs, people, today);
  const items = views
    .flatMap((v) => computeReminderDates(v.doc.type, v.doc.expiryDate).filter((d) => d >= today).map((date) => ({ v, date })))
    .sort((a, b) => a.date.localeCompare(b.date));

  function exportCalendar() {
    const events: IcsEvent[] = items.map(({ v, date }) => ({
      uid: `${v.doc.id}-${date}`,
      date,
      title: `${v.label}${v.person ? ` de ${v.person.firstName}` : ""} : à renouveler`,
      description: `Expire le ${formatDate(v.doc.expiryDate)}. Pensez aux délais de renouvellement.`,
    }));
    downloadFile("minddoc-rappels.ics", buildICS(events), "text/calendar");
  }

  return (
    <div>
      <h1 className="font-display text-3xl">Rappels</h1>

      <SectionTitle>À venir</SectionTitle>
      {items.length === 0 ? (
        <p className="text-mute">Aucun rappel à venir.</p>
      ) : (
        <ul className="flex flex-col gap-5 rounded-2xl bg-white p-5 shadow-[0_1px_0_#E4DED4]">
          {items.slice(0, 12).map(({ v, date }) => (
            <li key={`${v.doc.id}-${date}`} className="flex gap-3.5">
              <span aria-hidden="true" className={`mt-1.5 h-2.5 w-2.5 flex-none rounded-full ${STATUS_STYLE[v.status].dot}`} />
              <div>
                <div className="font-semibold">{v.label}{v.person ? ` · ${v.person.firstName}` : ""}</div>
                <div className="text-[13px] text-mute">
                  <time dateTime={date}>{formatDate(date)}</time> · {formatIn(daysBetween(today, date))}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <SectionTitle>Être prévenu</SectionTitle>
      <button type="button" onClick={exportCalendar} disabled={items.length === 0} className={`${btnOutline} disabled:opacity-40`}>
        Ajouter à mon agenda (.ics)
      </button>
      <p className="mt-2 text-[13px] text-mute">
        Importez le fichier dans Google Agenda, Apple Calendrier ou Outlook : les rappels sonneront même si vous n&apos;ouvrez jamais l&apos;app.
        Activez les notifications dans Réglages pour recevoir aussi les rappels sur votre téléphone.
      </p>
    </div>
  );
}
