import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

import { AuthProvider } from "@/components/AuthProvider";
import { SerwistProvider } from "@/components/SerwistClient";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const grotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
  weight: "700",
});

export const metadata: Metadata = {
  applicationName: "MindDoc",
  title: {
    default: "MindDoc – Vos documents toujours sous contrôle",
    template: "%s | MindDoc",
  },
  description:
    "Centralisez les documents de votre famille, suivez leurs dates d'expiration et recevez des rappels pour anticiper les renouvellements.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MindDoc",
  },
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="font-sans antialiased">
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:font-semibold focus:text-brand"
        >
          Aller au contenu
        </a>

        <SerwistProvider
          swUrl="/serwist/sw.js"
          disable={process.env.NODE_ENV === "development"}
        >
          <AuthProvider>
            {children}
          </AuthProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
