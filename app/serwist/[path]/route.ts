import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createSerwistRoute } from "@serwist/turbopack";

/**
 * Version des pages mises en cache à l'avance. On privilégie un identifiant de déploiement
 * (stable même sans dépôt Git) avant de retomber sur le commit local.
 */
function deploymentRevision() {
  const fromEnv =
    process.env.VERCEL_GIT_COMMIT_SHA ??
    process.env.GITHUB_SHA ??
    process.env.CI_COMMIT_SHA ??
    process.env.NEXT_DEPLOYMENT_ID;
  if (fromEnv) return fromEnv;

  try {
    const result = spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" });
    if (result.status === 0 && result.stdout?.trim()) return result.stdout.trim();
  } catch {
    /* dépôt absent (image de production, déploiement sans .git) */
  }

  return randomUUID();
}

const revision = deploymentRevision();
const PAGES = ["/", "/famille", "/echeances", "/reglages", "/document/new", "/~offline"];

// Le service worker est compilé par esbuild en dehors du graphe Next.js :
// on lui injecte explicitement la configuration publique Firebase au build.
const FIREBASE_SW_ENV = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
] as const;

const swDefine = Object.fromEntries(
  FIREBASE_SW_ENV.map((key) => [`process.env.${key}`, JSON.stringify(process.env[key] ?? "")]),
);

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  additionalPrecacheEntries: PAGES.map((url) => ({ url, revision })),
  swSrc: "app/sw.ts",
  useNativeEsbuild: true,
  esbuildOptions: { define: swDefine },
});
