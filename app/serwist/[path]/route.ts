import { spawnSync } from "node:child_process";
import { createSerwistRoute } from "@serwist/turbopack";

// Version des pages mises en cache à l'avance : change à chaque déploiement pour ne jamais servir une page périmée.
const revision = spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).stdout?.trim() || crypto.randomUUID();

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  additionalPrecacheEntries: [
    { url: "/", revision },
    { url: "/~offline", revision },
  ],
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
});
