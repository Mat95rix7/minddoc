"use client";

export type FeedbackStatus = { kind: "info" | "success" | "error"; text: string } | null;

const STYLES = {
  success: "bg-[#DFF1E7] text-[#175C39]",
  error: "bg-[#FADAD7] text-[#9A1F17]",
  info: "bg-white text-ink",
} as const;

const ICONS = { success: "✓", error: "⚠", info: "…" } as const;

export function Feedback({ status, onDismiss }: { status: FeedbackStatus; onDismiss?: () => void }) {
  if (!status) return null;
  return (
    <div
      role={status.kind === "error" ? "alert" : "status"}
      className={`flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${STYLES[status.kind]}`}
    >
      <span aria-hidden="true" className="mt-0.5">
        {ICONS[status.kind]}
      </span>
      <span className="min-w-0 flex-1">{status.text}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="-mr-1 shrink-0 rounded-lg px-2 py-0.5 text-xs font-semibold underline underline-offset-2"
          aria-label="Fermer le message"
        >
          Fermer
        </button>
      )}
    </div>
  );
}
