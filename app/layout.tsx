import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { TabBar } from "@/components/TabBar";
import { AuthProvider } from "@/components/AuthProvider";
import { AuthGate } from "@/components/AuthGate";
import { SerwistProvider } from "@/components/SerwistClient";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", weight: "700" });

export const metadata: Metadata = {
  title: "MindDoc",
  description: "Ne ratez plus jamais l'échéance d'un document d'identité de la famille.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MindDoc",
  },
  icons: {
    icon: "/favicon.ico",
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
        <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === "development"}>
          <AuthProvider>
            <main className="mx-auto min-h-dvh max-w-md px-5 pb-32 pt-12">
              <AuthGate>{children}</AuthGate>
            </main>
            <Suspense fallback={null}>
              <TabBar />
            </Suspense>
          </AuthProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
