/// <reference lib="esnext" />
/// <reference lib="webworker" />
import { defaultCache } from "@serwist/turbopack/worker";
import { getApp, getApps, initializeApp } from "firebase/app";
import { getMessaging, onBackgroundMessage } from "firebase/messaging/sw";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { NetworkOnly, Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // Ne jamais mettre en cache le retour d'un lien de connexion reçu par e-mail (code à usage unique).
    { matcher: ({ url }) => url.searchParams.has("oobCode"), handler: new NetworkOnly() },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [
      {
        url: "/~offline",
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();

// --- Notifications push (Firebase Cloud Messaging) ---
// Les variables NEXT_PUBLIC_* sont injectées au build par app/serwist/[path]/route.ts.
const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

function safeNotificationUrl(value: unknown): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/echeances";
}

if (apiKey && projectId && messagingSenderId && appId) {
  try {
    const app = getApps().length
      ? getApp()
      : initializeApp({ apiKey, authDomain, projectId, messagingSenderId, appId });
    const messaging = getMessaging(app);

    onBackgroundMessage(messaging, (payload) => {
      // Un message contenant un bloc `notification` est déjà affiché par le SDK Firebase.
      // Nos rappels sont data-only : c'est donc ce handler qui les affiche.
      if (payload.notification) return;
      const data = payload.data ?? {};
      const title = data.title || "MindDoc";
      const body = data.body || "";
      const url = safeNotificationUrl(data.url);
      const tag = typeof data.tag === "string" && data.tag ? data.tag : undefined;

      return self.registration.showNotification(title, {
        body,
        icon: "/icon-192x192.png",
        badge: "/icon-192x192.png",
        data: { url },
        tag,
      });
    });
  } catch (error) {
    console.warn("[sw] Firebase Messaging non initialisé", error);
  }
}

// Ouvre la bonne page de l'application (ou refocalise l'onglet existant) au clic.
self.addEventListener("notificationclick", (event) => {
  const data = event.notification.data as { url?: unknown } | undefined;
  const target = safeNotificationUrl(data?.url);
  event.notification.close();

  event.waitUntil(
    (async () => {
      const url = new URL(target, self.location.origin);
      if (url.origin !== self.location.origin) return;

      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const existing = windows.find((client) => {
        try {
          return new URL(client.url).origin === self.location.origin;
        } catch {
          return false;
        }
      });

      if (existing) {
        const focused = await existing.focus();
        if ("navigate" in focused) {
          try {
            await focused.navigate(url.href);
          } catch {
            /* navigation refusée (fenêtre en cours de fermeture) : l'onglet reste ouvert */
          }
        }
        return;
      }
      await self.clients.openWindow(url.href);
    })(),
  );
});
