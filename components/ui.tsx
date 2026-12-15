import Link from "next/link";
import type { Person } from "@/data/types";
import { formatDate, formatLeft, progress, statusAriaLabel, STATUS_STYLE, type DocView } from "@/lib/format";

export function Avatar({ person, size = 44 }: { person?: Person; size?: number }) {
  return (
    <div
      aria-hidden="true"
      className="grid flex-none place-items-center rounded-full font-display text-white"
      style={{ width: size, height: size, background: person?.color ?? "#5B6663", fontSize: size * 0.4 }}
    >
      {person?.firstName.charAt(0).toUpperCase() ?? "?"}
    </div>
  );
}

export function StatusBadge({ v }: { v: DocView }) {
  return (
    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[v.status].badge}`}>
      <span aria-hidden="true">{formatLeft(v.daysLeft)}</span>
      <span className="sr-only">{statusAriaLabel(v)}</span>
    </span>
  );
}

/**
 * Carte de document. `actions` (boutons d'icône) s'affiche dans un pied de carte,
 * en dehors du lien : la carte reste cliquable sans imbriquer de bouton dans un <a>.
 */
// export function DocCard({
//   v,
//   href,
//   showPerson = true,
// }: {
//   v: DocView;
//   href?: string;
//   showPerson?: boolean;
// }) {
//   const content = (
//     <div className="p-4">
//       <div className="flex items-center gap-3.5">
//         {showPerson && <Avatar person={v.person} />}
//         <div className="min-w-0 flex-1">
//           <div className="font-semibold">{v.label}</div>
//           <div className="truncate text-[13px] text-mute">
//             {showPerson && v.person ? `${v.person.firstName} · ` : ""}
//             expire le <time dateTime={v.doc.expiryDate}>{formatDate(v.doc.expiryDate)}</time>
//           </div>
//         </div>
//         <StatusBadge v={v} />
//         {href && (
//           <span aria-hidden="true" className="shrink-0 text-xl leading-none text-mute">›</span>
//         )}
//       </div>
//       <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#ECE7DE]">
//         <div
//           className={`h-full rounded-full ${STATUS_STYLE[v.status].bar}`}
//           style={{ width: `${progress(v) * 100}%` }}
//         />
//       </div>
//     </div>
//   );

//   const cardClass = "block overflow-hidden rounded-2xl bg-white shadow-[0_1px_0_#E4DED4]";

//   return href ? (
//     <Link
//       href={href}
//       className={`${cardClass} outline-none focus-visible:ring-2 focus-visible:ring-black/20 active:bg-sand/60`}
//     >
//       {content}
//     </Link>
//   ) : (
//     <div className={cardClass}>{content}</div>
//   );
// }

export function DocCard({ v, href, showPerson = true }: { v: DocView; href?: string; showPerson?: boolean }) {
  const s = STATUS_STYLE[v.status];

  const content = (
    <div className="p-4">
      <div className="flex items-center gap-3.5">
        {showPerson && <Avatar person={v.person} />}
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{v.label}</div>
          <div className="truncate text-[13px] text-mute">
            {showPerson && v.person ? `${v.person.firstName} · ` : ""}
            expire le <time dateTime={v.doc.expiryDate}>{formatDate(v.doc.expiryDate)}</time>
          </div>
        </div>
        <StatusBadge v={v} />
        {href && <span aria-hidden="true" className="shrink-0 text-xl leading-none text-mute">›</span>}
      </div>
      <div aria-hidden="true" className={`mt-3 h-1.5 overflow-hidden rounded-full ${s.track}`}>
        <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${progress(v) * 100}%` }} />
      </div>
    </div>
  );

  const cardClass = `block overflow-hidden rounded-2xl ${s.card}`;

  return href ? (
    <Link
      href={href}
      className={`${cardClass} outline-none transition focus-visible:ring-2 focus-visible:ring-black/20 active:brightness-95`}
    >
      {content}
    </Link>
  ) : (
    <div className={cardClass}>{content}</div>
  );
}
export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2 mt-6 text-[13px] font-semibold uppercase tracking-wider text-mute">{children}</h2>;
}

export const btnPrimary =
  "flex h-[52px] w-full items-center justify-center rounded-2xl bg-brand text-base font-semibold text-white disabled:opacity-40";
export const btnOutline =
  "flex h-[52px] w-full items-center justify-center rounded-2xl border-[1.5px] border-brand bg-white text-base font-semibold text-brand";

export function Select({
  id, label, value, onChange, children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        name={id}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full appearance-none rounded-xl border-[1.5px] border-line bg-white pl-3 pr-10 text-base font-medium text-ink"
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-mute"
        fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}