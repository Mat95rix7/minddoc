"use client";
import Link from "next/link";
import { useState } from "react";
import { MAX_FIRST_NAME } from "@/data/constants";
import { useDocuments, usePeople } from "@/data/hooks";
import { repo } from "@/data/repo";
import { buildViews, STATUS_LABEL, STATUS_STYLE } from "@/lib/format";
import { useToday } from "@/lib/useToday";
import { Avatar, btnPrimary } from "@/components/ui";

export default function Family() {
  const people = usePeople();
  const docs = useDocuments();
  const today = useToday();
  const [name, setName] = useState("");
  const [isChild, setIsChild] = useState(false);
  if (!people || !docs || !today) return <p className="text-mute">Chargement…</p>;

  const views = buildViews(docs, people, today);

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    repo.addPerson(name, isChild, people!.length);
    setName("");
    setIsChild(false);
  }

  return (
    <div>
      <h1 className="font-display text-3xl">Famille</h1>
      <ul className="mt-5 flex flex-col gap-3">
        {people.map((p) => {
          const mine = views.filter((v) => v.doc.personId === p.id);
          const worst = mine[0];
          return (
            <li key={p.id}>
              <Link href={`/personne/${p.id}`} className="flex items-center gap-3.5 rounded-2xl bg-white p-4 shadow-[0_1px_0_#E4DED4]">
                <Avatar person={p} />
                <div className="flex-1">
                  <div className="font-semibold">{p.firstName}</div>
                  <div className="text-[13px] text-mute">
                    {p.isChild ? "Enfant · " : ""}{mine.length} document{mine.length > 1 ? "s" : ""}
                  </div>
                </div>
                {worst && <span aria-hidden="true" className={`h-3 w-3 rounded-full ${STATUS_STYLE[worst.status].dot}`} />}
                {worst && <span className="sr-only">Statut : {STATUS_LABEL[worst.status]}</span>}
              </Link>
            </li>
          );
        })}
      </ul>

      <form onSubmit={add} className="mt-8 flex flex-col gap-3 rounded-2xl bg-sand p-4">
        <label htmlFor="fn" className="text-[13px] font-semibold uppercase tracking-wider text-mute">Ajouter une personne</label>
        <input id="fn" name="firstName" autoComplete="given-name" value={name} maxLength={MAX_FIRST_NAME}
          onChange={(e) => setName(e.target.value)} placeholder="Prénom"
          className="h-12 rounded-xl border-[1.5px] border-line bg-white px-3 text-base" />
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" checked={isChild} onChange={(e) => setIsChild(e.target.checked)} className="h-5 w-5 accent-brand" />
          C&apos;est un enfant (mineur)
        </label>
        <button type="submit" disabled={!name.trim()} className={btnPrimary}>Ajouter</button>
      </form>
    </div>
  );
}
