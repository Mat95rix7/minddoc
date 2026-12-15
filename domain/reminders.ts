import { addDays, addMonths, ISODate, todayISO } from "./dates";
import { DocumentTypeId, DOCUMENT_TYPES } from "./documentTypes";

/** Toutes les dates de rappel d'un document, triées de la plus ancienne à la plus récente. */
export function computeReminderDates(type: DocumentTypeId, expiryDate: ISODate): ISODate[] {
  const dates = DOCUMENT_TYPES[type].reminders.map((r) =>
    r.unit === "month" ? addMonths(expiryDate, -r.value) : addDays(expiryDate, -r.value)
  );
  return [...new Set(dates)].sort();
}

/**
 * Prochain rappel à envoyer (>= aujourd'hui), ou null s'il n'y en a plus.
 * À stocker dans `nextReminderAt` pour que le cron ne requête que les échéances du jour.
 */
export function nextReminderAt(
  type: DocumentTypeId,
  expiryDate: ISODate,
  today: ISODate = todayISO()
): ISODate | null {
  return computeReminderDates(type, expiryDate).find((d) => d >= today) ?? null;
}

/**
 * Prochain rappel strictement postérieur à `today`.
 * Utilisé par le cron une fois le rappel du jour envoyé, pour ne pas le renvoyer le lendemain.
 */
export function nextReminderAfter(
  type: DocumentTypeId,
  expiryDate: ISODate,
  today: ISODate = todayISO()
): ISODate | null {
  return computeReminderDates(type, expiryDate).find((d) => d > today) ?? null;
}
