"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { DocumentForm } from "@/components/DocumentForm";

function NewDocument() {
  const personId = useSearchParams().get("personId");
  // `key` remonte le formulaire quand on change de personne : son état repart de zéro.
  return <DocumentForm key={personId ?? "new"} initialPerson={personId} />;
}

export default function NewDocumentPage() {
  return (
    <Suspense fallback={<p className="text-mute">Chargement…</p>}>
      <NewDocument />
    </Suspense>
  );
}