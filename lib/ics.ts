import type { ISODate } from "@/domain";
import { addDays } from "@/domain";

export interface IcsEvent {
  uid: string;
  date: ISODate;
  title: string;
  description?: string;
}

/** Échappement des propriétés texte du RFC 5545 (antislash, retours à la ligne, ; et ,). */
const escapeText = (value: string) =>
  value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");

const compact = (iso: ISODate) => iso.replaceAll("-", "");

/**
 * Découpe une ligne selon la limite de 75 octets UTF-8 du RFC 5545.
 * Les lignes de continuation commencent par une espace ; un caractère accentué
 * n'est jamais coupé au milieu de sa séquence UTF-8.
 */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  let bytes = 0;

  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      parts.push(current);
      current = ` ${char}`;
      bytes = 1 + size;
    } else {
      current += char;
      bytes += size;
    }
  }
  parts.push(current);
  return parts.join("\r\n");
}

/** Événements « journée entière » avec une alarme à 9 h le jour même. */
export function buildICS(events: IcsEvent[]): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MindDoc//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:MindDoc",
  ];

  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      // L'UID vient d'un identifiant Firestore : on l'échappe pour qu'un identifiant
      // contenant un retour à la ligne ne puisse pas injecter de propriétés ICS.
      `UID:${escapeText(e.uid)}@minddoc`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(e.date, 1))}`,
      `SUMMARY:${escapeText(e.title)}`,
      ...(e.description ? [`DESCRIPTION:${escapeText(e.description)}`] : []),
      "STATUS:CONFIRMED",
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(e.title)}`,
      "TRIGGER:PT9H",
      "END:VALARM",
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}

export function downloadFile(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Laisse au navigateur le temps de démarrer le téléchargement avant de libérer l'URL.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
