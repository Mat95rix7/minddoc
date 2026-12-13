import Dexie, { type EntityTable } from "dexie";
import type { IdDocument, Person } from "./types";

class AppDB extends Dexie {
  people!: EntityTable<Person, "id">;
  documents!: EntityTable<IdDocument, "id">;

  constructor() {
    super("papiers");
    this.version(1).stores({
      people: "id",
      documents: "id, personId, expiryDate, nextReminderAt",
    });
  }
}

export const db = new AppDB();
