export type DocumentTypeId =
  | "passport"
  | "national_id"
  | "driving_license"
  | "residence_permit"
  | "visa"
  | "consular_card"
  | "other";

export type ReminderOffset = { unit: "month" | "day"; value: number };

export interface DocumentTypeRule {
  id: DocumentTypeId;
  label: string;
  /** Durée de validité indicative (années), pour pré-remplir la date d'expiration. À vérifier auprès des autorités. */
  defaultValidityYears: { adult: number; minor: number } | null;
  /** Passe en orange quand il reste moins de X mois. */
  warnMonths: number;
  /** Passe en rouge quand il reste moins de X mois. */
  urgentMonths: number;
  /** Rappels envoyés avant l'expiration. */
  reminders: ReminderOffset[];
}

const m = (value: number): ReminderOffset => ({ unit: "month", value });
const d = (value: number): ReminderOffset => ({ unit: "day", value });

export const DOCUMENT_TYPES: Record<DocumentTypeId, DocumentTypeRule> = {
  passport: {
    id: "passport",
    label: "Passeport",
    defaultValidityYears: { adult: 10, minor: 5 },
    warnMonths: 9, // beaucoup de pays exigent 3 à 6 mois de validité restante
    urgentMonths: 3,
    reminders: [m(9), m(6), m(3), m(1), d(7)],
  },
  national_id: {
    id: "national_id",
    label: "Carte d'identité",
    defaultValidityYears: { adult: 10, minor: 5 },
    warnMonths: 6,
    urgentMonths: 2,
    reminders: [m(6), m(3), m(1), d(7)],
  },
  driving_license: {
    id: "driving_license",
    label: "Permis de conduire",
    defaultValidityYears: { adult: 15, minor: 15 },
    warnMonths: 3,
    urgentMonths: 1,
    reminders: [m(3), m(1), d(7)],
  },
  residence_permit: {
    id: "residence_permit",
    label: "Titre de séjour",
    defaultValidityYears: null, // varie selon le titre
    warnMonths: 6, // la préfecture demande souvent 2 à 4 mois d'avance
    urgentMonths: 3,
    reminders: [m(6), m(4), m(3), m(2), m(1), d(7)],
  },
    consular_card: {
    id: "consular_card",
    label: "Carte consulaire",
    defaultValidityYears: { adult: 5, minor: 5 },
    warnMonths: 6,
    urgentMonths: 2,
    reminders: [m(6), m(3), m(1), d(7)],
  },
    visa: {
    id: "visa",
    label: "Visa",
    defaultValidityYears: null,
    warnMonths: 3,
    urgentMonths: 1,
    reminders: [m(3), m(1), d(7)],
  },
  other: {
    id: "other",
    label: "Autre document",
    defaultValidityYears: null,
    warnMonths: 3,
    urgentMonths: 1,
    reminders: [m(3), m(1), d(7)],
  },
};

export const DOCUMENT_TYPE_LIST = Object.values(DOCUMENT_TYPES);
