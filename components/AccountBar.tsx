"use client";
import Link from "next/link";
import { useDisplayName } from "@/data/hooks";
import { useAuth } from "./AuthProvider";
import Image from "next/image";

/** En-tête minimal : wordmark à gauche, avatar du compte à droite. */
export function AccountBar() {
  const { user } = useAuth();
  const { name } = useDisplayName();
  const label = name || "Mon compte";
  const initial = label.charAt(0).toUpperCase();

  return (
    <header className="mb-4 flex items-center justify-between">
      <Link
        href="/dashboard"
        aria-label="MindDoc, accueil"
        className="flex min-h-11 items-center gap-2 font-display text-[32px] leading-none tracking-tight"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white">
              M
        </span>
        <span>
          Mind<span className="text-brand">Doc</span>
        </span>
      </Link>

      {user && (
        <Link
          href="/settings"
          aria-label={`Compte connecté : ${label}. Ouvrir les réglages`}
          className="grid h-11 w-11 place-items-center rounded-full transition-opacity active:opacity-70"
        >
          {user.photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full ring-1 ring-black/5"
            />
          ) : (
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-items-center rounded-full bg-brand/10 font-display text-sm text-brand ring-1 ring-brand/10"
            >
              {initial}
            </span>
          )}
        </Link>
      )}
    </header>
  );
}