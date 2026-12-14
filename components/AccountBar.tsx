"use client";
import Link from "next/link";
import { useDisplayName } from "@/data/hooks";
import { useAuth } from "./AuthProvider";

function LogoMark() {
  return (
    <span
      aria-hidden="true"
      className="grid h-9 w-9 place-items-center rounded-xl bg-brand shadow-[0_1px_0_rgba(0,0,0,0.12)]"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
        <path d="M14 3v5h5" />
        <path d="m9 14 2 2 4-4" />
      </svg>
    </span>
  );
}

/** En-tête : identité de l'app à gauche, pastille du compte (photo Google ou initiale) à droite. */
export function AccountBar() {
  const { user } = useAuth();
  const { name } = useDisplayName();
  const label = name || "Mon compte";
  const initial = label.charAt(0).toUpperCase();

  return (
    <header className="mb-4 flex items-center justify-between">
      <Link href="/" aria-label="MindDoc, accueil" className="flex min-h-11 items-center gap-2.5">
        <LogoMark />
        <span className="font-display text-[22px] leading-none tracking-tight">
          Mind<span className="text-brand">Doc</span>
        </span>
      </Link>

      {user && (
        <Link
          href="/reglages"
          aria-label={`Compte connecté : ${label}. Ouvrir les réglages`}
          className="flex min-h-11 items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3.5 shadow-[0_1px_0_#E4DED4] active:opacity-90"
        >
          {user.photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full" />
          ) : (
            <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-brand font-display text-sm text-white">
              {initial}
            </span>
          )}
          <span className="max-w-[7rem] truncate text-[13px] font-semibold">{label}</span>
        </Link>
      )}
    </header>
  );
}