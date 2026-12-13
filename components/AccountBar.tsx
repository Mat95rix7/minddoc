"use client";
import Link from "next/link";
import { useDisplayName } from "@/data/hooks";
import { useAuth } from "./AuthProvider";

/** Pastille du compte connecté (photo Google ou initiale) : mène aux réglages. */
export function AccountBar() {
  const { user } = useAuth();
  const { name } = useDisplayName();
  if (!user) return null;
  const label = name || "Mon compte";
  const initial = label.charAt(0).toUpperCase();

  return (
    <div className="mb-3 flex justify-end">
      <Link
        href="/reglages"
        aria-label={`Compte connecté : ${label}. Ouvrir les réglages`}
        className="flex min-h-11 items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3.5 shadow-[0_1px_0_#E4DED4]"
      >
        {user.photoURL ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full" />
        ) : (
          <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-brand font-display text-sm text-white">
            {initial}
          </span>
        )}
        <span className="max-w-[9rem] truncate text-[13px] font-semibold">{label}</span>
      </Link>
    </div>
  );
}