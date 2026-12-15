// Dates manipulées en "YYYY-MM-DD" (pas de fuseau horaire = pas de bugs de décalage).
export type ISODate = string;

export function parseISO(iso: ISODate): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISO(date: Date): ISODate {
  return date.toISOString().slice(0, 10);
}

/** Date du jour dans le fuseau local de l'utilisateur. */
export function todayISO(now: Date = new Date()): ISODate {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/**
 * Date du jour dans un fuseau horaire IANA donné (ex. « Europe/Paris »).
 * Utilisée côté serveur pour que le cron raisonne sur la date locale des utilisateurs,
 * pas sur celle du serveur (souvent UTC).
 */
export function todayInTimeZone(timeZone: string, now: Date = new Date()): ISODate {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Délai avant le prochain minuit local, avec un plancher d'une seconde. */
export function msUntilNextMidnight(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(1000, next.getTime() - now.getTime());
}

/** Ajoute des mois en gardant le jour, ramené à la fin du mois si besoin (31 janv. -1 mois -> 28/29 févr.). */
export function addMonths(iso: ISODate, months: number): ISODate {
  const d = parseISO(iso);
  const day = d.getUTCDate();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)
  ).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return toISO(target);
}

export function addDays(iso: ISODate, days: number): ISODate {
  const d = parseISO(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toISO(d);
}

/** Nombre de jours de `from` à `to` (négatif si `to` est avant `from`). */
export function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((parseISO(to).getTime() - parseISO(from).getTime()) / 86_400_000);
}

/**
 * Vérifie qu'une valeur est une date "YYYY-MM-DD" réelle.
 * Rejette notamment 2025-02-30, 2025-13-01 ou 2025-00-10, que la regex seule laisserait passer.
 */
export function isValidISODate(value: unknown): value is ISODate {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseISO(value);
  return !Number.isNaN(date.getTime()) && toISO(date) === value;
}
