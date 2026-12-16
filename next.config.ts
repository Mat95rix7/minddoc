import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const useEmulators = process.env.NEXT_PUBLIC_USE_EMULATORS === "true";
// Firebase Auth peut utiliser un domaine personnalisé : l'autoriser dans la CSP.
const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim();
const authOrigins = authDomain ? [`https://${authDomain}`] : [];

// Sources tierces réellement utilisées : Firebase/Google Sign-In et reCAPTCHA (App Check).
const GOOGLE_SCRIPTS = [
  "https://apis.google.com",
  "https://accounts.google.com",
  "https://www.google.com",
  "https://www.gstatic.com",
  "https://www.recaptcha.net",
];

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${GOOGLE_SCRIPTS.join(" ")}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.googleusercontent.com https://www.gstatic.com",
  "font-src 'self' data:",
  [
    "connect-src 'self'",
    "https://*.googleapis.com",
    "https://*.google.com",
    "https://*.gstatic.com",
    "https://*.googleusercontent.com",
    "https://*.firebaseapp.com",
    "https://*.web.app",
    "https://*.firebaseio.com",
    "wss://*.firebaseio.com",
    "https://www.recaptcha.net",
    ...authOrigins,
    isDev ? "ws://localhost:* ws://127.0.0.1:* ws://192.168.1.50:*" : "",
    isDev || useEmulators ? "http://localhost:* http://127.0.0.1:* ws://192.168.1.50:*" : "",
  ].filter(Boolean).join(" "),
  [
    "frame-src 'self'",
    "https://*.firebaseapp.com",
    "https://*.web.app",
    ...authOrigins,
    "https://accounts.google.com",
    "https://www.google.com",
    "https://www.recaptcha.net",
    "https://recaptcha.google.com",
  ].join(" "),
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "media-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  // Firebase Auth ouvre une popup Google : garder l'opener pour que la connexion fonctionne.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  ...(isDev
    ? []
    : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
