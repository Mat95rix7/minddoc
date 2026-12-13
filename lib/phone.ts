/** Convertit un numéro saisi à la française (06 12 34 56 78) en format international (+33612345678). */
export function toE164(input: string): string {
  const d = input.replace(/[\s.\-()]/g, "");
  if (d.startsWith("+")) return d;
  if (d.startsWith("00")) return `+${d.slice(2)}`;
  if (/^0\d{9}$/.test(d)) return `+33${d.slice(1)}`;
  return d; // Firebase refusera un format invalide (auth/invalid-phone-number)
}
