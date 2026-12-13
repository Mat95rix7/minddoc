import type { DocumentTypeId, ISODate } from "@/domain";

export interface Person {
  id: string;
  firstName: string;
  isChild: boolean;
  color: string;
}

export interface IdDocument {
  id: string;
  personId: string;
  type: DocumentTypeId;
  issueDate?: ISODate;
  expiryDate: ISODate;
  /** Prochaine date de rappel (utile plus tard pour le cron côté serveur). */
  nextReminderAt: ISODate | null;
}
