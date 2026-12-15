import { DOCUMENT_TYPES, getStatus, parseISO, type DocumentStatus, type ISODate } from "@/domain";
import type { IdDocument, Person } from "@/data/types";

const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const formatDate = (iso: ISODate) => dateFmt.format(parseISO(iso));

/** Version courte pour les badges : "12 j", "4 mois", "2 ans". */
export function formatLeft(days: number) {
  if (days < 0) return "Expiré";
  if (days < 60) return `${days} j`;
  if (days < 730) return `${Math.round(days / 30.44)} mois`;
  return `${Math.round(days / 365.25)} ans`;
}

/** Version phrase : "dans 12 jours", "expiré depuis 3 jours". */
export function formatIn(days: number) {
  const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;
  if (days < 0) return `expiré depuis ${plural(-days, "jour")}`;
  if (days === 0) return "aujourd'hui";
  if (days < 60) return `dans ${plural(days, "jour")}`;
  if (days < 730) return `dans ${Math.round(days / 30.44)} mois`;
  return `dans ${Math.round(days / 365.25)} ans`;
}

export const STATUS_LABEL: Record<DocumentStatus, string> = {
  valid: "Valide",
  soon: "À renouveler bientôt",
  urgent: "À renouveler rapidement",
  expired: "Expiré",
};

export interface DocView {
  doc: IdDocument;
  person?: Person;
  label: string;
  status: DocumentStatus;
  daysLeft: number;
}

/** Libellé complet pour les lecteurs d'écran : la couleur et « 12 j » ne suffisent pas. */
export function statusAriaLabel(v: DocView): string {
  if (v.status === "expired") {
    const days = Math.abs(v.daysLeft);
    return `Expiré depuis ${days} jour${days > 1 ? "s" : ""}`;
  }
  return `${STATUS_LABEL[v.status]} — ${formatIn(v.daysLeft)}`;
}

/** Associe documents et personnes, calcule les statuts, trie du plus urgent au moins urgent. */
export function buildViews(docs: IdDocument[], people: Person[], today: ISODate): DocView[] {
  const byId = new Map(people.map((p) => [p.id, p]));
  return docs
    .map((doc) => {
      const { status, daysLeft } = getStatus(doc.type, doc.expiryDate, today);
      return { doc, person: byId.get(doc.personId), label: DOCUMENT_TYPES[doc.type].label, status, daysLeft };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

// export const STATUS_STYLE: Record<DocumentStatus, { badge: string; bar: string; dot: string }> = {
//   valid: { badge: "bg-[#DFF1E7] text-[#175C39]", bar: "bg-[#1F7A4D]", dot: "bg-[#1F7A4D]" },
//   soon: { badge: "bg-[#FCE8D0] text-[#8A4300]", bar: "bg-[#B85C00]", dot: "bg-[#B85C00]" },
//   urgent: { badge: "bg-[#FADAD7] text-[#9A1F17]", bar: "bg-[#B3261E]", dot: "bg-[#B3261E]" },
//   expired: { badge: "bg-[#FADAD7] text-[#9A1F17]", bar: "bg-[#B3261E]", dot: "bg-[#B3261E]" },
// };

/** Part de validité restante (0 à 1), pour la barre de progression. */
export function progress(v: DocView) {
  if (v.daysLeft < 0) return 0;
  const { issueDate, expiryDate } = v.doc;
  const total = issueDate ? Math.max(1, (parseISO(expiryDate).getTime() - parseISO(issueDate).getTime()) / 86_400_000) : 365 * 5;
  return Math.min(1, Math.max(0.04, v.daysLeft / total));
}

export const STATUS_STYLE: Record<
  DocumentStatus,
  { badge: string; bar: string; dot: string; card: string; track: string }
> = {
  valid: {
    badge: "bg-[#DFF1E7] text-[#175C39]",
    bar: "bg-[#1F7A4D]",
    dot: "bg-[#1F7A4D]",
    card: "bg-white shadow-[0_1px_0_#E4DED4]",
    track: "bg-[#ECE7DE]",
  },
  soon: {
    badge: "bg-[#FCE8D0] text-[#8A4300]",
    bar: "bg-[#B85C00]",
    dot: "bg-[#B85C00]",
    card: "bg-[#FFF8EF] shadow-[0_0_0_1px_#F6DFC2]",
    track: "bg-black/[0.06]",
  },
  urgent: {
    badge: "bg-[#FADAD7] text-[#9A1F17]",
    bar: "bg-[#B3261E]",
    dot: "bg-[#B3261E]",
    card: "bg-[#FEF1F0] shadow-[0_0_0_1px_#F5CFCB]",
    track: "bg-black/[0.06]",
  },
  expired: {
    badge: "bg-[#FADAD7] text-[#9A1F17]",
    bar: "bg-[#B3261E]",
    dot: "bg-[#B3261E]",
    card: "bg-[#FEF1F0] shadow-[0_0_0_1px_#F5CFCB]",
    track: "bg-black/[0.06]",
  },
};
