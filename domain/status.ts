import { addMonths, daysBetween, ISODate, todayISO } from "./dates";
import { DocumentTypeId, DOCUMENT_TYPES } from "./documentTypes";

export type DocumentStatus = "valid" | "soon" | "urgent" | "expired";

export interface StatusResult {
  status: DocumentStatus;
  /** Jours restants (négatif si expiré). */
  daysLeft: number;
}

export function getStatus(
  type: DocumentTypeId,
  expiryDate: ISODate,
  today: ISODate = todayISO()
): StatusResult {
  const rule = DOCUMENT_TYPES[type];
  const daysLeft = daysBetween(today, expiryDate);

  if (daysLeft < 0) return { status: "expired", daysLeft };
  if (today >= addMonths(expiryDate, -rule.urgentMonths)) return { status: "urgent", daysLeft };
  if (today >= addMonths(expiryDate, -rule.warnMonths)) return { status: "soon", daysLeft };
  return { status: "valid", daysLeft };
}

/** Correspondance statut -> couleur du tableau de bord. */
export const STATUS_COLOR: Record<DocumentStatus, "green" | "orange" | "red"> = {
  valid: "green",
  soon: "orange",
  urgent: "red",
  expired: "red",
};

/** Pré-remplit la date d'expiration à partir de la date d'émission (suggestion modifiable). */
export function suggestExpiry(
  type: DocumentTypeId,
  issueDate: ISODate,
  isMinor: boolean
): ISODate | null {
  const years = DOCUMENT_TYPES[type].defaultValidityYears;
  if (!years) return null;
  return addMonths(issueDate, 12 * (isMinor ? years.minor : years.adult));
}
