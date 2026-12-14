"use client";
import Link from "next/link";
import { useState } from "react";
import { MAX_FIRST_NAME } from "@/data/constants";
import { useDocuments, usePeople } from "@/data/hooks";
import { repo } from "@/data/repo";
import { buildViews, STATUS_LABEL, STATUS_STYLE } from "@/lib/format";
import { useToday } from "@/lib/useToday";
import { useConfirm } from "@/components/ConfirmSheet";
import { IconButton, TrashIcon } from "@/components/Icons";
import { Avatar, btnPrimary } from "@/components/ui";

export default function Family() {
  const people = usePeople();
  const docs = useDocuments();
  const today = useToday();
  const { confirm, dialog } = useConfirm();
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
          const count = `${mine.length} document${mine.length > 1 ? "s" : ""}`;

          return (
            <li
              key={p.id}
              className="group relative flex items-center rounded-3xl bg-white p-2 shadow-[0_1px_0_#E4DED4,0_8px_24px_-12px_rgba(40,30,10,0.12)] ring-1 ring-black/[0.03] transition active:scale-[0.99]"
            >
              <Link
                href={`/personne/${p.id}`}
                className="flex min-w-0 flex-1 items-center gap-3.5 rounded-2xl p-2.5 outline-none focus-visible:ring-2 focus-visible:ring-black/20"
              >
                <Avatar person={p} />

                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-semibold leading-tight">
                    {p.firstName}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[13px] text-mute">
                    {p.isChild && (
                      <span className="rounded-full bg-[#F3EEE5] px-2 py-0.5 text-[11px] font-medium text-[#6B6355]">
                        Enfant
                      </span>
                    )}
                    <span>{count}</span>
                  </div>
                </div>

                {worst && (
                  <span
                    title={`Statut : ${STATUS_LABEL[worst.status]}`}
                    className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#F8F5EF] px-2.5 py-1 text-[12px] font-medium"
                    aria-hidden="true"
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${STATUS_STYLE[worst.status].dot}`} />
                  </span>
                )}
                {worst && <span className="sr-only">Statut : {STATUS_LABEL[worst.status]}</span>}
              </Link>

              {/* Séparateur + action, dans la carte */}
              <div className="mx-1 h-8 w-px shrink-0 bg-[#EDE7DB]" aria-hidden="true" />

              <IconButton
                label={`Supprimer ${p.firstName}`}
                tone="danger"
                onClick={async () => {
                  const ok = await confirm({
                    title: `Supprimer ${p.firstName} ?`,
                    message: "Tous ses documents seront aussi supprimés. Cette action est définitive.",
                    confirmLabel: "Supprimer la personne",
                  });
                  if (ok) repo.deletePerson(p.id);
                }}
              >
                <TrashIcon />
              </IconButton>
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
        <button type="submit" disabled={!name.trim()} className={`${btnPrimary} disabled:opacity-40`}>Ajouter</button>
      </form>

      {dialog}
    </div>
  );
}