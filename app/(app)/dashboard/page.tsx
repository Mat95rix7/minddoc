// "use client";
// import Link from "next/link";
// import { parseISO } from "@/domain";
// import { useDisplayName, useDocuments, usePeople } from "@/data/hooks";
// import { repo } from "@/data/repo";
// import { buildViews, formatIn } from "@/lib/format";
// import { useToday } from "@/lib/useToday";
// import { btnOutline, btnPrimary, DocCard, SectionTitle } from "@/components/ui";

// const DATE_FMT = new Intl.DateTimeFormat("fr-FR", {
//   weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
// });

// export default function Dashboard() {
//   const { name } = useDisplayName();
//   const people = usePeople();
//   const docs = useDocuments();
//   const today = useToday();
//   if (!people || !docs || !today) return <p className="text-mute">Chargement…</p>;

//   if (people.length === 0) {
//     return (
//       <div className="flex flex-col gap-4 pt-6">
//         <h1 className="font-display text-3xl leading-tight">Bienvenue sur MindDoc</h1>
//         <p className="text-mute">
//           Suivez les dates d&apos;expiration des documents d&apos;identité de toute la famille et recevez des rappels bien avant qu&apos;il ne soit trop tard.
//           Vos données sont synchronisées avec votre compte et restent accessibles hors ligne. Nous ne stockons jamais les numéros de documents.
//         </p>
//         <Link href="/family" className={btnPrimary}>Ajouter une première personne</Link>
//         <button type="button" onClick={() => repo.seedDemo()} className={btnOutline}>Essayer avec des données de démo</button>
//       </div>
//     );
//   }

//   const firstName = (name.includes("@") ? name.split("@")[0] : name).split(" ")[0];
//   const views = buildViews(docs, people, today);
//   const attention = views.filter((v) => v.status !== "valid");
//   const fine = views.filter((v) => v.status === "valid");
//   const first = attention[0];
//   const total = views.length;

//   return (
//     <div>
//       <p className="text-[13px] capitalize text-mute">{DATE_FMT.format(parseISO(today))}</p>
//       <h1 className="font-display text-3xl leading-tight">Bonjour{firstName ? ` ${firstName}` : ""}</h1>

//       <section className="mt-5 rounded-3xl bg-brand p-5 text-white">
//         <p className="font-display text-[22px] leading-tight">
//           {attention.length === 0
//             ? total === 0 ? "Aucun document pour l'instant" : "Tout est à jour"
//             : `${attention.length} document${attention.length > 1 ? "s" : ""} demande${attention.length > 1 ? "nt" : ""} votre attention`}
//         </p>
//         <p className="mt-2 text-sm text-[#D7EDE8]">
//           {first
//             ? `Prochaine échéance : ${first.label}${first.person ? ` de ${first.person.firstName}` : ""}, ${formatIn(first.daysLeft)}.`
//             : total === 0
//               ? "Ajoutez un document pour démarrer le suivi."
//               : `${total} document${total > 1 ? "s" : ""} suivi${total > 1 ? "s" : ""}, aucune échéance proche.`}
//         </p>
//       </section>

//       {attention.length > 0 && (
//         <>
//           <SectionTitle>À surveiller</SectionTitle>
//           <div className="flex flex-col gap-3">
//             {attention.map((v) => <DocCard key={v.doc.id} v={v} href={`/document/${v.doc.id}`} />)}
//           </div>
//         </>
//       )}

//       {fine.length > 0 && (
//         <Link
//           href="/deadlines"
//           className="mt-3 flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 shadow-[0_1px_0_#E4DED4] active:bg-sand/60"
//         >
//           <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#1F7A4D]" />
//           <span className="text-[15px] font-medium">
//             {fine.length} document{fine.length > 1 ? "s" : ""} en règle
//           </span>
//           <span aria-hidden="true" className="ml-auto text-xl leading-none text-mute">›</span>
//         </Link>
//       )}

//       <Link href="/document/new" className={`${btnPrimary} mt-6`}>Ajouter un document</Link>
//     </div>
//   );
// } 
"use client";

import Link from "next/link";
import { useDisplayName, useDocuments, usePeople } from "@/data/hooks";
import { repo } from "@/data/repo";
import { buildViews, formatIn } from "@/lib/format";
import { useToday } from "@/lib/useToday";
import { btnOutline, btnPrimary } from "@/components/ui";

export default function Dashboard() {
  const { name } = useDisplayName();
  const people = usePeople();
  const docs = useDocuments();
  const today = useToday();

  if (!people || !docs || !today) {
    return <p className="text-mute">Chargement…</p>;
  }

  if (people.length === 0) {
    return (
      <div className="flex flex-col gap-4 pt-6">
        <h1 className="font-display text-3xl leading-tight">Bienvenue sur MindDoc</h1>
        <p className="text-mute">
          Suivez les dates d&apos;expiration des documents d&apos;identité de toute la famille
          et recevez des rappels bien avant qu&apos;il ne soit trop tard. Vos données sont
          synchronisées avec votre compte et restent accessibles hors ligne. Nous ne
          stockons jamais les numéros de documents.
        </p>
        <Link href="/family" className={btnPrimary}>
          Ajouter une première personne
        </Link>
        <button type="button" onClick={() => repo.seedDemo()} className={btnOutline}>
          Essayer avec des données de démo
        </button>
      </div>
    );
  }

  const firstName = (name.includes("@") ? name.split("@")[0] : name).split(" ")[0];
  const views = buildViews(docs, people, today).sort((a, b) => a.daysLeft - b.daysLeft);
  const attentionCount = views.filter((v) => v.status !== "valid").length;
  const upcoming = views.slice(0, 3);
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div>
      <div className="rounded-[2rem] border border-ink/10 bg-white p-6 shadow-2xl shadow-ink/10">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-mute">Votre espace familial</p>
            <h1 className="mt-1 truncate text-2xl font-bold">
              Bonjour{firstName ? ` ${firstName}` : ""} 👋
            </h1>
          </div>
          <Link
            href="/family"
            aria-label={`Gérer la famille (${people.length})`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xl"
          >
            👨‍👩‍👧‍👦
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-brand/5 p-4">
            <p className="text-sm text-mute">Documents suivis</p>
            <p className="mt-2 text-3xl text-center font-bold text-brand">{pad(views.length)}</p>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4">
            <p className="text-sm text-mute">À surveiller</p>
            <p className="mt-2 text-3xl text-center font-bold text-amber-600">{pad(attentionCount)}</p>
          </div>
        </div>

        <div className="mt-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Prochaines échéances</h2>
            {views.length > 0 && (
              <Link href="/deadlines" className="text-xs font-semibold text-brand">
                Tout voir
              </Link>
            )}
          </div>

          {upcoming.length === 0 && (
            <p className="border-t border-ink/5 py-4 text-sm text-mute">
              Aucun document pour l&apos;instant.
            </p>
          )}

          {upcoming.map((v) => {
            const color =
              v.daysLeft < 0
                ? "bg-red-500"
                : v.status === "valid"
                  ? "bg-emerald-500"
                  : "bg-amber-400";

            return (
              <Link
                key={v.doc.id}
                href={`/document/${v.doc.id}`}
                className="flex items-center justify-between gap-3 border-t border-ink/5 py-4 active:bg-sand/60"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${color}`} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{v.label}</span>
                    <span className="block text-xs text-mute">{v.person?.firstName}</span>
                  </span>
                </span>
                <span className="shrink-0 text-xs font-semibold text-mute">
                  {v.status === "valid" ? "En règle" : formatIn(v.daysLeft)}
                </span>
              </Link>
            );
          })}
        </div>

        <Link href="/settings" className="mt-4 flex items-center gap-3 rounded-2xl bg-brand/5 p-4">
          <span aria-hidden="true" className="text-xl">🔔</span>
          <span className="text-sm leading-5 text-ink">
            <strong>Un rappel au bon moment.</strong>
            <br />
            Gérer mes notifications
          </span>
        </Link>
      </div>

      <Link href="/document/new" className={`${btnPrimary} mt-6`}>
        Ajouter un document
      </Link>
    </div>
  );
}