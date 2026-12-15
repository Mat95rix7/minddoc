import type { ISODate } from "./dates";
import { DOCUMENT_TYPES, type DocumentTypeId } from "./documentTypes";

export interface ReminderNotice {
  type: DocumentTypeId;
  /** Prénom de la personne concernée, si disponible. */
  personName?: string;
  expiryDate: ISODate;
}

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

/** Date lisible au format français court : 2026-12-31 -> 31/12/2026. */
function formatFrDate(iso: ISODate): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function describe(item: ReminderNotice): string {
  const label = DOCUMENT_TYPES[item.type].label;
  const withPerson = item.personName ? `${label} de ${item.personName}` : label;
  return `${withPerson} (${formatFrDate(item.expiryDate)})`;
}

/**
 * Construit le contenu d'une notification de rappel pour un appareil.
 * Un seul rappel par famille et par jour : plusieurs documents dus le même jour sont regroupés.
 */
export function buildReminderNotification(items: ReminderNotice[], today: ISODate): PushPayload {
  const title = "Rappel MindDoc";
  let summary: string;

  if (items.length === 1) {
    const [item] = items;
    const label = DOCUMENT_TYPES[item.type].label;
    const withPerson = item.personName ? `${label} de ${item.personName}` : label;
    summary = `${withPerson} expire le ${formatFrDate(item.expiryDate)}.`;
  } else if (items.length === 2) {
    summary = `${describe(items[0])} et ${describe(items[1])} arrivent à expiration.`;
  } else {
    const extra = items.length - 2;
    summary = `${describe(items[0])}, ${describe(items[1])} et ${extra} autre${extra > 1 ? "s" : ""} document${extra > 1 ? "s" : ""} arrivent à expiration.`;
  }

  return {
    title,
    body: `${summary} Pensez au renouvellement.`.slice(0, 300),
    url: "/echeances",
    tag: `minddoc-rappel-${today}`,
  };
}
