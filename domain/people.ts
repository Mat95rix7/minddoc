export interface PersonName {
  firstName: string;
  isChild: boolean;
}

const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

/** Adultes d'abord, puis enfants ; chaque groupe trié par prénom. */
export function comparePeople(a: PersonName, b: PersonName): number {
  if (a.isChild !== b.isChild) return a.isChild ? 1 : -1;
  return collator.compare(a.firstName, b.firstName);
}

/** Copie triée : l'ordre de Firestore ne doit pas dépendre des identifiants de documents. */
export function sortPeople<T extends PersonName>(people: readonly T[]): T[] {
  return [...people].sort(comparePeople);
}
