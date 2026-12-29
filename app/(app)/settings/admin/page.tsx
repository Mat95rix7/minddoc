"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import type { AdminUser } from "@/app/api/admin/users/route";

type Status = "loading" | "ready" | "error" | "forbidden";
type Sort = "documents" | "signup" | "activity";

const SORTS: { id: Sort; label: string }[] = [
  { id: "documents", label: "Documents" },
  { id: "signup", label: "Inscription" },
  { id: "activity", label: "Activité" },
];

const DAY = 86_400_000;
const WEEK = 7 * DAY;
const PAGE_SIZE = 30;

// Gardé en mémoire tant que l'onglet n'est pas rechargé.
let cache: { uid: string; users: AdminUser[]; now: number } | null = null;

function time(iso: string | null | undefined) {
  if (!iso) return 0;
  const value = new Date(iso).getTime();
  return Number.isFinite(value) ? value : 0;
}

function isActive(iso: string | null | undefined, now: number) {
  const t = time(iso);
  return now > 0 && t > 0 && now - t < WEEK;
}

function ago(iso: string | null | undefined, now: number) {
  const timestamp = time(iso);
  if (!timestamp || !now) return null;

  const days = Math.floor((now - timestamp) / DAY);

  if (days <= 0) return "Aujourd'hui";
  if (days === 1) return "Hier";
  if (days < 30) return `Il y a ${days} jours`;

  return new Date(timestamp).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: "users" | "file" | "people" | "activity" | "search" | "refresh" | "back";
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === "users" && (
        <>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </>
      )}
      {name === "file" && (
        <>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M8 13h8M8 17h8" />
        </>
      )}
      {name === "people" && (
        <>
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20v-1a6 6 0 0 1 12 0v1M17 11a3 3 0 1 0-2-5.2M18 14a5 5 0 0 1 3 5v1" />
        </>
      )}
      {name === "activity" && <path d="M3 12h4l3-9 4 18 3-9h4" />}
      {name === "search" && (
        <>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </>
      )}
      {name === "refresh" && (
        <>
          <path d="M20 7v5h-5M4 17v-5h5" />
          <path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" />
        </>
      )}
      {name === "back" && <path d="m15 18-6-6 6-6" />}
    </svg>
  );
}

function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: "users" | "file" | "people" | "activity";
}) {
  return (
    <div className="p-4">
      <div className="flex items-center justify-center gap-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EEF3EC] text-[#456C4B]">
          <Icon name={icon} className="h-4.5 w-4.5" />
        </span>
        <p className="min-w-0 truncate font-display text-2xl font-semibold leading-none tracking-tight text-brand tabular-nums">
          {value.toLocaleString("fr-FR")}
        </p>
      </div>
      <p className="mt-2.5 truncate text-xs text-center text-[#85877F]">{label}</p>
    </div>
  );
}

function UserRow({
  user: u,
  now,
  sort,
}: {
  user: AdminUser;
  now: number;
  sort: Sort;
}) {
  const label = u.name?.trim() || u.email || "Sans nom";
  const active = isActive(u.lastSignIn, now);
  const lastSeen = ago(u.lastSignIn, now);
  const signup = ago(u.createdAt, now);

  const meta = [
    lastSeen ? `Vu : ${lastSeen.toLowerCase()}` : "Jamais connecté",
    `${u.people} personne${u.people === 1 ? "" : "s"}`,
    sort === "signup" && signup ? `Inscrit : ${signup.toLowerCase()}` : null,
  ].filter(Boolean);

  return (
    <li className="flex items-center gap-3 px-4 py-3.5">
      <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#EDF2EB] font-display text-base font-semibold text-[#496D4D]">
        {label.charAt(0).toUpperCase()}
        <span
          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
            active ? "bg-emerald-500" : "bg-[#C8C8C1]"
          }`}
        >
          <span className="sr-only">
            {active ? "Actif cette semaine" : "Inactif cette semaine"}
          </span>
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[#303B31]">{label}</p>
        {u.name?.trim() && u.email && (
          <p className="truncate text-xs text-[#92938B]">{u.email}</p>
        )}
        <p className="mt-0.5 truncate text-xs text-[#A0A198]">
          {meta.join(" · ")}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className="font-display text-xl font-semibold leading-none text-[#344C37] tabular-nums">
          {u.documents}
        </p>
        <p className="mt-1 text-[11px] text-[#92938B]">
          doc{u.documents === 1 ? "" : "s"}
        </p>
      </div>
    </li>
  );
}

function Skeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Chargement des données"
      className="mt-6 animate-pulse space-y-4 motion-reduce:animate-none"
    >
      <div className="h-[168px] rounded-2xl bg-white sm:h-[84px]" />
      <div className="h-12 rounded-xl bg-white" />
      <div className="h-11 rounded-xl bg-white" />
      <div className="h-64 rounded-2xl bg-white" />
    </div>
  );
}

export default function AdminPage() {
  const { user } = useAuth();

  const [status, setStatus] = useState<Status>("loading");
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  // 0 tant que les données ne sont pas chargées : évite Date.now() au prérendu.
  const [now, setNow] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("documents");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const fetchUsers = useCallback(async (currentUser: NonNullable<typeof user>) => {
    const token = await currentUser.getIdToken();

    const res = await fetch("/api/admin/users", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (res.status === 401 || res.status === 403) {
      cache = null;
      return { kind: "forbidden" as const };
    }

    if (!res.ok) throw new Error("Réponse invalide");

    const data = (await res.json()) as { users?: AdminUser[] };

    if (!Array.isArray(data.users)) throw new Error("Réponse invalide");

    const snapshot = { uid: currentUser.uid, users: data.users, now: Date.now() };
    cache = snapshot;
    return { kind: "ok" as const, snapshot };
  }, []);

  const refresh = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);

    try {
      const result = await fetchUsers(user);
      if (result.kind === "forbidden") {
        setStatus("forbidden");
        return;
      }
      setUsers(result.snapshot.users);
      setNow(result.snapshot.now);
      setStatus("ready");
    } catch {
      // On conserve les données déjà affichées si une actualisation échoue.
      setStatus("error");
    } finally {
      setRefreshing(false);
    }
  }, [user, fetchUsers]);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    const cached = cache?.uid === user.uid ? cache : null;

    Promise.resolve().then(() => {
      if (cancelled) return;
      setRefreshing(true);
      if (cached) {
        setUsers(cached.users);
        setNow(cached.now);
        setStatus("ready");
      }
    });

    fetchUsers(user)
      .then((result) => {
        if (cancelled) return;
        if (result.kind === "forbidden") {
          setStatus("forbidden");
          return;
        }
        setUsers(result.snapshot.users);
        setNow(result.snapshot.now);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      })
      .finally(() => {
        if (!cancelled) setRefreshing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, fetchUsers]);

  const stats = useMemo(() => {
    if (!users) return null;

    return {
      accounts: users.length,
      docs: users.reduce((sum, u) => sum + (u.documents || 0), 0),
      people: users.reduce((sum, u) => sum + (u.people || 0), 0),
      active: users.filter((u) => isActive(u.lastSignIn, now)).length,
    };
  }, [users, now]);

  const filtered = useMemo(() => {
    if (!users) return [];

    const q = query.trim().toLowerCase();

    const list = q
      ? users.filter((u) =>
          `${u.name ?? ""} ${u.email ?? ""}`.toLowerCase().includes(q),
        )
      : users;

    return [...list].sort((a, b) => {
      if (sort === "documents") return b.documents - a.documents;
      if (sort === "signup") return time(b.createdAt) - time(a.createdAt);
      return time(b.lastSignIn) - time(a.lastSignIn);
    });
  }, [users, query, sort]);

  const visible = filtered.slice(0, limit);

  if (status === "forbidden") {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-2xl border border-[#EDEAE3] bg-white p-8 text-center">
        <p className="font-display text-xl font-semibold text-[#344C37]">
          Accès indisponible
        </p>
        <p className="mt-2 text-sm text-[#85877F]">
          Vous n&apos;avez pas les autorisations nécessaires pour ouvrir cette
          page.
        </p>
        <Link
          href="/settings"
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#344C37] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#263B2C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#829A7D]/30"
        >
          Retour aux réglages
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      {/* En-tête */}
      <header className="flex items-center gap-2">
        <Link
          href="/settings"
          aria-label="Retour aux réglages"
          className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[#6F7568] transition-colors hover:bg-white hover:text-[#344C37] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#829A7D]/30"
        >
          <Icon name="back" className="h-5 w-5" />
        </Link>

        <h1 className="flex-1 font-display text-2xl font-semibold tracking-tight text-[#263B2C]">
          Administration
        </h1>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={refreshing}
          aria-label={refreshing ? "Actualisation en cours" : "Actualiser"}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#E6E5DE] bg-white text-[#526653] shadow-sm transition-colors hover:border-[#B9C9B6] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#829A7D]/30 disabled:opacity-60"
        >
          <Icon
            name="refresh"
            className={`h-[18px] w-[18px] ${
              refreshing ? "animate-spin motion-reduce:animate-none" : ""
            }`}
          />
        </button>
      </header>

      {status === "loading" && !users && <Skeleton />}

      {status === "error" && (
        <div
          role="alert"
          className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-[#F0DAD5] bg-[#FFF8F6] p-4"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#963E32]">
              Chargement impossible
            </p>
            <p className="mt-0.5 text-xs text-[#A36B62]">
              {users
                ? "Les données affichées peuvent ne pas être à jour."
                : "Vérifiez votre connexion, puis réessayez."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            className="min-h-11 shrink-0 rounded-xl bg-[#963E32] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#963E32]/25 disabled:opacity-50"
          >
            Réessayer
          </button>
        </div>
      )}

      {users && stats && (
        <>
          {/* Chiffres clés */}
          <section aria-label="Chiffres clés" className="mt-5">
            <div className="grid grid-cols-2 divide-x-2 divide-y-2 divide-[#F0EEE8] overflow-hidden rounded-2xl border border-[#EDEAE3] bg-white sm:grid-cols-4 sm:divide-y-0">
              <Stat label="Comptes" value={stats.accounts} icon="users" />
              <Stat label="Actifs (7 j)" value={stats.active} icon="activity" />
              <Stat label="Personnes" value={stats.people} icon="people" />
              <Stat label="Documents" value={stats.docs} icon="file" />
            </div>
          </section>

          {/* Utilisateurs */}
          <section aria-label="Utilisateurs" className="mt-7">
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#9A9B93]"
              />
              <label htmlFor="admin-search" className="sr-only">
                Rechercher un utilisateur
              </label>
              <input
                id="admin-search"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(PAGE_SIZE);
                }}
                placeholder="Rechercher un nom ou un e-mail"
                autoComplete="off"
                className="h-12 w-full rounded-xl border border-[#E8E7E0] bg-white pl-11 pr-4 text-base text-[#303D32] outline-none transition-shadow placeholder:text-[#A5A69E] focus:border-[#91A68B] focus:ring-4 focus:ring-[#829A7D]/15"
              />
            </div>

            {/* Tri */}
            <div
              role="group"
              aria-label="Trier par"
              className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-[#EFEEE8] p-1"
            >
              {SORTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={sort === s.id}
                  onClick={() => {
                    setSort(s.id);
                    setLimit(PAGE_SIZE);
                  }}
                  className={`min-h-10 rounded-lg text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#829A7D]/30 ${
                    sort === s.id
                      ? "bg-white text-[#344C37] shadow-sm"
                      : "text-[#777A71] hover:text-[#344C37]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <p
              className="mt-4 px-1 text-xs text-[#96978F]"
              aria-live="polite"
            >
              {filtered.length === users.length
                ? `${users.length} compte${users.length === 1 ? "" : "s"}`
                : `${filtered.length} résultat${filtered.length === 1 ? "" : "s"} sur ${users.length}`}
            </p>

            {filtered.length === 0 ? (
              <div className="mt-2 flex flex-col items-center rounded-2xl border border-[#EDEAE3] bg-white px-5 py-12 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#F3F4EF] text-[#87947F]">
                  <Icon name="search" className="h-5 w-5" />
                </span>
                <p className="mt-4 text-sm font-semibold text-[#465345]">
                  Aucun utilisateur trouvé
                </p>
                <p className="mt-1 text-xs text-[#96978F]">
                  Essayez un autre nom ou une autre adresse e-mail.
                </p>
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="mt-4 min-h-11 px-3 text-sm font-semibold text-[#557451] hover:underline"
                  >
                    Effacer la recherche
                  </button>
                )}
              </div>
            ) : (
              <>
                <ul className="mt-2 divide-y divide-[#F0EEE8] overflow-hidden rounded-2xl border border-[#EDEAE3] bg-white">
                  {visible.map((u) => (
                    <UserRow key={u.uid} user={u} now={now} sort={sort} />
                  ))}
                </ul>

                {filtered.length > visible.length && (
                  <button
                    type="button"
                    onClick={() => setLimit((n) => n + PAGE_SIZE)}
                    className="mt-3 min-h-12 w-full rounded-xl border border-[#E6E5DE] bg-white text-sm font-semibold text-[#526653] transition-colors hover:border-[#B9C9B6] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#829A7D]/30"
                  >
                    Afficher plus ({filtered.length - visible.length})
                  </button>
                )}
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}