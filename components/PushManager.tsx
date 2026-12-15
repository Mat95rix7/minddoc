"use client";
import { useEffect } from "react";
import { useAuth } from "./AuthProvider";
import { listenForegroundPush, syncPushIfEnabled } from "@/lib/push";

/**
 * Reçoit les notifications push lorsque l'application est ouverte au premier plan
 * et maintient le jeton de l'appareil à jour s'il était déjà activé.
 * Le service worker Serwist gère le cas où l'application est fermée ou en arrière-plan.
 */
export function PushManager() {
  const { user } = useAuth();
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    void syncPushIfEnabled(uid);
    return listenForegroundPush();
  }, [uid]);

  return null;
}
