"use client";
import Link from "next/link";
import { useEffect } from "react";
import { btnOutline, btnPrimary } from "@/components/ui";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("[écran]", error);
  }, [error]);

  return (
    <div className="flex flex-col gap-4 pt-6">
      <h1 role="alert" className="font-display text-3xl leading-tight">Un problème est survenu</h1>
      <p className="text-mute">
        Cet écran n&apos;a pas pu s&apos;afficher. Vos données n&apos;ont pas été modifiées.
      </p>
      <button type="button" onClick={() => retry()} className={btnPrimary}>Réessayer</button>
      <Link href="/" className={btnOutline}>Retour à l&apos;accueil</Link>
    </div>
  );
}
