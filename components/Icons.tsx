"use client";
import Link from "next/link";
import type { ReactNode } from "react";

type IconProps = { className?: string };

function Svg({ children, className = "h-5 w-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const PencilIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </Svg>
);

export const TrashIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 6h18" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </Svg>
);

export const PlusIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </Svg>
);

export const ChevronLeftIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m15 18-6-6 6-6" />
  </Svg>
);

type Tone = "neutral" | "danger";

const base =
  "inline-flex h-11 w-11 shrink-0 items-center cursor-pointer justify-center rounded-full transition active:scale-95 active:opacity-80 disabled:opacity-40";
const tones: Record<Tone, string> = {
  neutral: "bg-sand text-ink",
  danger: "bg-[#FBEAE8] text-[#9A1F17]",
};

/** Bouton rond avec icône. `label` est obligatoire : il sert de nom accessible et d'infobulle. */
export function IconButton({
  label, onClick, tone = "neutral", disabled, children,
}: {
  label: string;
  onClick: () => void;
  tone?: Tone;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`${base} ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

/** Même rendu, mais c'est un lien (navigation). */
export function IconLink({
  label, href, tone = "neutral", children,
}: {
  label: string;
  href: string;
  tone?: Tone;
  children: ReactNode;
}) {
  return (
    <Link href={href} aria-label={label} title={label} className={`${base} ${tones[tone]}`}>
      {children}
    </Link>
  );
}