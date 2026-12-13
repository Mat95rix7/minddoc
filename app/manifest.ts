import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MindDoc — Papiers Famille",
    short_name: "MindDoc",
    description: "Suivi des documents d'identité de la famille",
    start_url: "/",
    display: "standalone",
    background_color: "#18367A",//"#F6F3EE"
    theme_color: "#18367A", //"#0F6B5E"
    lang: "fr",
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}