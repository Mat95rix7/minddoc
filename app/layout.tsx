import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { TabBar } from "@/components/TabBar";
import { AuthProvider } from "@/components/AuthProvider";
import { AuthGate } from "@/components/AuthGate";
import { SerwistProvider } from "@/components/SerwistClient";
import { PushManager } from "@/components/PushManager";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", weight: "700" });

export const metadata: Metadata = {
  applicationName: "MindDoc",
  title: "MindDoc",
  description: "Ne ratez plus jamais l'échéance d'un document d'identité de la famille.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MindDoc",
  },
  // `app/favicon.ico` est ajouté automatiquement par Next.js : ne pas le dupliquer ici.
  icons: {
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F6B5E",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="font-sans antialiased">
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:font-semibold focus:text-brand"
        >
          Aller au contenu
        </a>
        <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === "development"}>
          <AuthProvider>
            <main id="contenu" tabIndex={-1} className="mx-auto min-h-dvh max-w-md px-5 pb-32 pt-12">
              <AuthGate>{children}</AuthGate>
            </main>
            <PushManager />
            <Suspense fallback={null}>
              <TabBar />
            </Suspense>
          </AuthProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
