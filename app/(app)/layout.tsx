import { Suspense } from "react";
import { TabBar } from "@/components/TabBar";
import { AuthGate } from "@/components/AuthGate";
import { PushManager } from "@/components/PushManager";
import { Footer } from "@/components/Footer";

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AuthGate>
      <main
        id="contenu"
        tabIndex={-1}
        className="mx-auto min-h-dvh max-w-md pb-[calc(env(safe-area-inset-bottom)+6rem)] pt-[calc(env(safe-area-inset-top)+1rem)]"
      >
        {children}
        <Footer className="mt-4 py-3" />
      </main>
      <PushManager />
      <Suspense fallback={null}>
        <TabBar />
      </Suspense>
    </AuthGate>
  );
}