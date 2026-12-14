"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Options = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
};

function ConfirmSheet({
  title, message, confirmLabel = "Supprimer", cancelLabel = "Annuler", onClose,
}: Options & { onClose: (result: boolean) => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null);

useEffect(() => {
  const previous = document.activeElement as HTMLElement | null;
  document.body.style.overflow = "hidden";
  cancelRef.current?.focus();

  const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose(false);
  window.addEventListener("keydown", onKey);

  return () => {
    window.removeEventListener("keydown", onKey);
    document.body.style.overflow = ""; // et non une valeur mémorisée
    previous?.focus();
  };
}, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      {/* Fond */}
      <div
        className="absolute inset-0 animate-[fadeIn_.18s_ease-out] bg-black/45 motion-reduce:animate-none"
        onClick={() => onClose(false)}
        aria-hidden
      />
      {/* Feuille */}
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby={message ? "confirm-message" : undefined}
        className="relative w-full max-w-md animate-[sheetUp_.22s_ease-out] rounded-t-3xl bg-white px-5 pt-3 shadow-xl motion-reduce:animate-none sm:rounded-3xl sm:pb-5"
        style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-black/15 sm:hidden" aria-hidden />
        <h2 id="confirm-title" className="font-display text-xl leading-snug">{title}</h2>
        {message && (
          <p id="confirm-message" className="mt-1 text-[15px] text-mute">{message}</p>
        )}
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onClose(true)}
            className="min-h-12 w-full rounded-2xl bg-[#9A1F17] px-4 font-semibold text-white active:opacity-90"
          >
            {confirmLabel}
          </button>
          <button
            ref={cancelRef}
            type="button"
            onClick={() => onClose(false)}
            className="min-h-12 w-full rounded-2xl bg-sand px-4 font-semibold active:opacity-90"
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function useConfirm() {
  const [opts, setOpts] = useState<Options | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback(
    (o: Options) =>
      new Promise<boolean>((resolve) => {
        resolver.current = resolve;
        setOpts(o);
      }),
    [],
  );

  const close = useCallback((result: boolean) => {
    resolver.current?.(result);
    resolver.current = null;
    setOpts(null);
  }, []);

  const dialog: ReactNode = opts ? <ConfirmSheet {...opts} onClose={close} /> : null;
  return { confirm, dialog };
}