import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { firebase } from "@/lib/firebase";

export type PushStatus =
  | "enabled"
  | "disabled"
  | "denied"
  | "unsupported"
  | "install"
  | "not-configured"
  | "error";

const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
const SENDER_ID = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;

if (typeof window !== "undefined" && (!VAPID_KEY || !SENDER_ID)) {
  console.warn(
    "[push] Notifications non configurées : NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID et/ou " +
      "NEXT_PUBLIC_FIREBASE_VAPID_KEY sont absents du build (variables à définir sur Vercel puis redéployer).",
  );
}

const ICON = "/icon-192x192.png";
const BADGE = "/icon-192x192.png";

const tokenKey = (uid: string) => `minddoc.pushToken.${uid}`;

function readStoredToken(uid: string): string | null {
  try {
    return localStorage.getItem(tokenKey(uid));
  } catch {
    return null;
  }
}

function storeToken(uid: string, token: string | null) {
  try {
    if (token) localStorage.setItem(tokenKey(uid), token);
    else localStorage.removeItem(tokenKey(uid));
  } catch {
    /* stockage local indisponible : l'état restera « désactivé » tant que l'appareil n'est pas réenregistré */
  }
}

function pushConfig(): { vapidKey: string; senderId: string } | null {
  return VAPID_KEY && SENDER_ID ? { vapidKey: VAPID_KEY, senderId: SENDER_ID } : null;
}

function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function detectPlatform(): "ios" | "android" | "desktop" {
  if (isIOS()) return "ios";
  if (/Android/i.test(navigator.userAgent)) return "android";
  return "desktop";
}

function internalUrl(value: unknown): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/deadlines";
}

/** Empreinte SHA-256 du jeton : identifiant de document Firestore sûr et stable. */
async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Vérifie les prérequis navigateur. Retourne un statut bloquant, ou null si tout est prêt.
 * Sur iOS, les notifications web ne fonctionnent que dans l'application installée sur l'écran d'accueil.
 */
async function checkSupport(): Promise<PushStatus | null> {
  if (typeof window === "undefined") return "unsupported";
  if (isIOS() && !isStandalone()) return "install";
  if (!window.isSecureContext) return "unsupported";
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return "unsupported";
  }
  if (!pushConfig()) return "not-configured";
  try {
    const { isSupported } = await import("firebase/messaging");
    if (!(await isSupported())) return "unsupported";
  } catch {
    return "unsupported";
  }
  return null;
}

/** Récupère le service worker Serwist (scope « / ») qui reçoit aussi les messages push. */
async function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  let existing: ServiceWorkerRegistration | null = null;
  try {
    existing = (await navigator.serviceWorker.getRegistration("/")) ?? null;
  } catch {
    existing = null;
  }
  if (existing?.active) return existing;

  // Le service worker peut être en cours d'enregistrement (premier chargement) : attendre qu'il soit actif.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), existing ? 10_000 : 4_000);
  });
  try {
    return await Promise.race([navigator.serviceWorker.ready, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchToken(): Promise<string> {
  const config = pushConfig();
  if (!config) throw new Error("not-configured");
  const registration = await getRegistration();
  if (!registration) throw new Error("service-worker-unavailable");

  const { getMessaging, getToken } = await import("firebase/messaging");
  const { app } = firebase();
  const token = await getToken(getMessaging(app), {
    vapidKey: config.vapidKey,
    serviceWorkerRegistration: registration,
  });
  if (!token) throw new Error("empty-token");
  return token;
}

/** Attend une écriture réseau sans bloquer indéfiniment l'interface (file Firestore hors ligne). */
function settleWithin(promise: Promise<unknown>, ms: number): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, ms);
    promise.then(done, done);
  });
}

async function waitForWrite(write: Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), 8_000);
  });
  try {
    const result = await Promise.race([write.then(() => "ok" as const), timeout]);
    if (result === "timeout") {
      // L'écriture reste en file dans le cache Firestore persistant et partira au retour du réseau.
      void write.catch((error) => console.warn("[push] enregistrement différé impossible", error));
    }
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function saveDevice(uid: string, token: string): Promise<void> {
  const previous = readStoredToken(uid);
  const id = await hashToken(token);
  const { db } = firebase();
  const deviceRef = doc(db, "families", uid, "devices", id);
  const write = setDoc(deviceRef, {
    token,
    platform: detectPlatform(),
    updatedAt: serverTimestamp(),
  });
  // Hors ligne, l'écriture reste en file d'attente Firestore : ne pas bloquer l'interface.
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    void write.catch((error) => console.warn("[push] enregistrement de l'appareil impossible", error));
  } else {
    await waitForWrite(write);
  }
  storeToken(uid, token);

  // Le jeton FCM a changé : retire l'ancien appareil pour ne pas envoyer de doublons.
  if (previous && previous !== token) {
    try {
      const oldId = await hashToken(previous);
      if (oldId !== id) {
        await settleWithin(deleteDoc(doc(db, "families", uid, "devices", oldId)), 3_000);
      }
    } catch (error) {
      console.warn("[push] ancien appareil non supprimé", error);
    }
  }
}

/**
 * Statut des notifications pour cet appareil et synchronisation silencieuse du jeton
 * si l'appareil avait déjà été activé (jeton FCM renouvelé, règle Firestore corrigée…).
 * Sans jeton enregistré localement, l'état reste « disabled » : une désactivation explicite
 * ne doit pas se réactiver toute seule au simple retour sur la page.
 */
export async function getPushStatus(uid: string): Promise<PushStatus> {
  const blocked = await checkSupport();
  if (blocked) return blocked;
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission !== "granted") return "disabled";
  if (!readStoredToken(uid)) return "disabled";

  try {
    const token = await fetchToken();
    await saveDevice(uid, token);
    return "enabled";
  } catch (error) {
    console.warn("[push] synchronisation impossible", error);
    return "error";
  }
}

/**
 * Met à jour silencieusement l'appareil au chargement de l'application s'il était déjà
 * activé (ex. jeton FCM renouvelé par le navigateur). N'active jamais un appareil désactivé.
 */
export async function syncPushIfEnabled(uid: string): Promise<void> {
  if (typeof window === "undefined" || typeof Notification === "undefined") return;
  if (Notification.permission !== "granted" || !readStoredToken(uid)) return;
  if (!pushConfig()) return;
  const blocked = await checkSupport();
  if (blocked) return;

  try {
    const token = await fetchToken();
    await saveDevice(uid, token);
  } catch (error) {
    console.warn("[push] synchronisation silencieuse impossible", error);
  }
}

/** Demande l'autorisation (à appeler depuis un clic) puis enregistre l'appareil pour les rappels. */
export async function enablePush(uid: string): Promise<PushStatus> {
  if (typeof window === "undefined") return "unsupported";
  if (isIOS() && !isStandalone()) return "install";
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return "unsupported";
  }
  if (!pushConfig()) return "not-configured";

  // Appel direct dans le geste utilisateur : iOS Safari exige que la demande soit synchrone.
  let permission: NotificationPermission;
  try {
    permission = await Notification.requestPermission();
  } catch {
    return "unsupported";
  }
  if (permission === "denied") return "denied";
  if (permission !== "granted") return "disabled";

  const blocked = await checkSupport();
  if (blocked) return blocked;

  try {
    const token = await fetchToken();
    await saveDevice(uid, token);
    return "enabled";
  } catch (error) {
    console.warn("[push] activation impossible", error);
    return "error";
  }
}

/** Désinscrit cet appareil (document Firestore + jeton FCM). */
export async function disablePush(uid: string): Promise<void> {
  let token = readStoredToken(uid);
  if (!token && pushConfig() && typeof Notification !== "undefined" && Notification.permission === "granted") {
    try {
      token = await fetchToken();
    } catch {
      /* pas de jeton récupérable : rien à supprimer côté Firestore */
    }
  }

  if (token) {
    try {
      const { db } = firebase();
      const id = await hashToken(token);
      await settleWithin(deleteDoc(doc(db, "families", uid, "devices", id)), 3_000);
    } catch (error) {
      console.warn("[push] suppression de l'appareil impossible", error);
    }
  }
  storeToken(uid, null);

  if (pushConfig()) {
    try {
      const { isSupported, deleteToken, getMessaging } = await import("firebase/messaging");
      if (await isSupported()) {
        const { app } = firebase();
        await settleWithin(deleteToken(getMessaging(app)), 3_000);
      }
    } catch (error) {
      console.warn("[push] désinscription FCM impossible", error);
    }
  }
}

/** Affiche une notification locale immédiate pour vérifier l'affichage sur l'appareil. */
export async function sendTestNotification(): Promise<boolean> {
  try {
    const registration = await getRegistration();
    if (!registration) return false;
    await registration.showNotification("MindDoc", {
      body: "Les notifications fonctionnent sur cet appareil.",
      icon: ICON,
      badge: BADGE,
      data: { url: "/settings" },
      tag: "minddoc-test",
    });
    return true;
  } catch (error) {
    console.warn("[push] notification de test impossible", error);
    return false;
  }
}

async function showSystemNotification(title: string, body: string, url: string, tag?: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const options: NotificationOptions = { body, icon: ICON, badge: BADGE, data: { url }, tag };
  try {
    const registration = await getRegistration();
    if (registration) {
      await registration.showNotification(title, options);
      return;
    }
    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch (error) {
    console.warn("[push] affichage de la notification impossible", error);
  }
}

/**
 * Écoute les messages FCM reçus lorsque l'application est visible (le service worker
 * ne les affiche pas lui-même dans ce cas) et affiche la notification système.
 */
export function listenForegroundPush(): () => void {
  if (typeof window === "undefined" || !pushConfig()) return () => {};
  let unsubscribe: (() => void) | null = null;
  let cancelled = false;

  void (async () => {
    try {
      const { isSupported, getMessaging, onMessage } = await import("firebase/messaging");
      if (!(await isSupported())) return;
      const { app } = firebase();
      const messaging = getMessaging(app);
      const off = onMessage(messaging, (payload) => {
        const data = payload.data ?? {};
        const title = data.title || payload.notification?.title || "MindDoc";
        const body = data.body || payload.notification?.body || "";
        const url = internalUrl(data.url);
        const tag = typeof data.tag === "string" && data.tag ? data.tag : undefined;
        void showSystemNotification(title, body, url, tag);
      });
      if (cancelled) off();
      else unsubscribe = off;
    } catch (error) {
      console.warn("[push] écoute au premier plan impossible", error);
    }
  })();

  return () => {
    cancelled = true;
    unsubscribe?.();
  };
}
