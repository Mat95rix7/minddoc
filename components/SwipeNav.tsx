"use client";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

// Même ordre que les onglets de la TabBar.
const PAGES = ["/dashboard", "/family", "/deadlines", "/settings"];

const MIN_DISTANCE = 70; // px à parcourir pour changer de page
const MAX_DURATION = 600; // ms : au-delà, ce n'est pas un balayage
const EDGE = 24; // px réservés au geste « retour » du système

// Endroits où le glissement horizontal sert déjà à autre chose.
const IGNORE = "input, textarea, select, [contenteditable='true'], [data-no-swipe]";

export function SwipeNav() {
  const pathname = usePathname();
  const router = useRouter();
  // Signale à la transition que la nouvelle page est affichée.
  const pageReady = useRef<(() => void) | null>(null);

  useEffect(() => {
    pageReady.current?.();
    pageReady.current = null;
  }, [pathname]);

  useEffect(() => {
    const index = PAGES.indexOf(pathname);
    if (index === -1) return; // pas de balayage sur les autres pages

    // Précharge les pages voisines pour un changement rapide.
    [PAGES[index - 1], PAGES[index + 1]].forEach((href) => href && router.prefetch(href));

    let start: { x: number; y: number; time: number } | null = null;

    const navigate = (href: string, direction: "next" | "prev") => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || reduced) {
        router.push(href);
        return;
      }
      const root = document.documentElement;
      root.dataset.swipe = direction;
      const transition = document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            pageReady.current = resolve;
            router.push(href);
          })
      );
      transition.finished.finally(() => delete root.dataset.swipe);
    };

    const onStart = (e: TouchEvent) => {
      start = null;
      const { clientX: x, clientY: y } = e.touches[0];
      const target = e.target as Element;
      if (e.touches.length > 1) return; // zoom à deux doigts
      if (x < EDGE || x > window.innerWidth - EDGE) return;
      if (target.closest(IGNORE)) return;
      if (document.querySelector("dialog[open], [aria-modal='true']")) return;
      if (document.documentElement.dataset.swipe) return; // animation en cours
      start = { x, y, time: Date.now() };
    };

    const onEnd = (e: TouchEvent) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      const duration = Date.now() - start.time;
      start = null;

      if (duration > MAX_DURATION) return;
      if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 2) return; // défilement vertical

      // Glisser vers la gauche = page suivante, vers la droite = page précédente.
      const next = PAGES[index + (dx < 0 ? 1 : -1)];
      if (next) navigate(next, dx < 0 ? "next" : "prev");
    };

    const onCancel = () => {
      start = null;
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    window.addEventListener("touchcancel", onCancel, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onCancel);
    };
  }, [pathname, router]);

  return null;
}