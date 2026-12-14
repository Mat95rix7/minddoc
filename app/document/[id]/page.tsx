"use client";
import Link from "next/link";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { useDocuments } from "@/data/hooks";
import { DocumentForm } from "@/components/DocumentForm";

function EditDocumentContent() {
  const { id } = useParams<{ id: string }>();
  const docs = useDocuments();

  if (!docs) return <p className="text-mute">Chargement…</p>;

  const editing = docs.find((d) => d.id === id);
  if (!editing) {
    return (
      <p>
        Document introuvable.{" "}
        <Link href="/" className="font-semibold text-brand">Retour</Link>
      </p>
    );
  }

  return <DocumentForm key={editing.id} initialPerson={editing.personId} editing={editing} />;
}

export default function EditDocumentPage() {
  return (
    <Suspense fallback={<p className="text-mute">Chargement…</p>}>
      <EditDocumentContent />
    </Suspense>
  );
}