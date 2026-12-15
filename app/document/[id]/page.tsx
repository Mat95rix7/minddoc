"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useDocuments, usePeople } from "@/data/hooks";
import { repo } from "@/data/repo";
import { buildViews, formatDate, formatLeft, progress, STATUS_STYLE } from "@/lib/format";
import { useToday } from "@/lib/useToday";
import { Avatar, btnOutline, btnPrimary, StatusBadge } from "@/components/ui";

function DocumentDetail() {
  const { id } = useParams<{ id: string }>();
  const docs = useDocuments();
  const people = usePeople();
  const today = useToday();
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
  const close = () => setEditing(false);
  const onPageShow = (e: PageTransitionEvent) => {
    if (e.persisted) close(); // retour depuis le cache navigateur (bfcache)
  };
  window.addEventListener("pageshow", onPageShow);
  return () => {
    window.removeEventListener("pageshow", onPageShow);
    close(); // page démontée ou mise en veille par Next
  };
}, []);

  if (!docs || !people || !today) return <p className="text-mute">Chargement…</p>;

  const v = buildViews(docs, people, today).find((x) => x.doc.id === id);
  if (!v) {
    return (
      <p>
        Document introuvable.{" "}
        <Link href="/" className="font-semibold text-brand">Retour</Link>
      </p>
    );
  }

  const s = STATUS_STYLE[v.status];

  const startEdit = () => {
    setDate(v.doc.expiryDate);
    setEditing(true);
  };

  const save = () => {
    if (!date) return;
    repo.saveDocument({
      id: v.doc.id,
      personId: v.doc.personId,
      type: v.doc.type,
      issueDate: v.doc.issueDate,
      expiryDate: date,
    });
    setEditing(false);
  };

  return (
    <div>
      <Link
        href={v.person ? `/personne/${v.doc.personId}` : "/"}
        className="inline-flex min-h-11 items-center text-[13px] font-semibold text-brand"
      >
        ‹ Retour
      </Link>

      <div className="mt-1 flex items-center gap-3.5">
        <Avatar person={v.person} size={52} />
        <div className="min-w-0">
          <h1 className="font-display text-[28px] leading-tight">{v.label}</h1>
          {v.person && <p className="text-[13px] text-mute">{v.person.firstName}</p>}
        </div>
      </div>

      <section className={`mt-5 rounded-3xl p-5 ${s.card}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[13px] text-mute">Expire le</p>
            <p className="mt-0.5 font-display text-[22px] leading-tight">
              <time dateTime={v.doc.expiryDate}>{formatDate(v.doc.expiryDate)}</time>
            </p>
          </div>
          <StatusBadge v={v} />
        </div>

        <div aria-hidden="true" className={`mt-4 h-1.5 overflow-hidden rounded-full ${s.track}`}>
          <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${progress(v) * 100}%` }} />
        </div>
        <p className="mt-2 text-[13px] text-mute">{formatLeft(v.daysLeft)}</p>
      </section>

      {editing ? (
        <section className="mt-5 rounded-2xl bg-white p-4 shadow-[0_1px_0_#E4DED4]">
          <label htmlFor="expiry" className="text-[13px] font-semibold">
            Nouvelle date d&apos;expiration
          </label>
          <input
            id="expiry"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-2 h-12 w-full rounded-xl border-[1.5px] border-line bg-white px-3 text-base font-medium text-ink"
          />
          <div className="mt-4 flex gap-3">
            <button type="button" onClick={() => setEditing(false)} className={btnOutline}>
              Annuler
            </button>
            <button type="button" onClick={save} disabled={saving || !date} className={btnPrimary}>
              Enregistrer
            </button>
          </div>
        </section>
      ) : (
        <button type="button" onClick={startEdit} className={`${btnOutline} mt-5`}>
          Modifier la date d&apos;expiration
        </button>
      )}
    </div>
  );
}

function DocumentDetailKeyed() {
  const { id } = useParams<{ id: string }>();
  return <DocumentDetail key={id} />;
}

export default function DocumentPage() {
  return (
    <Suspense fallback={<p className="text-mute">Chargement…</p>}>
      <DocumentDetailKeyed />
    </Suspense>
  );
}