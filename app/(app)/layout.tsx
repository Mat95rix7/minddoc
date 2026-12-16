import { Suspense } from "react";
import { TabBar } from "@/components/TabBar";
import { AuthGate } from "@/components/AuthGate";
import { PushManager } from "@/components/PushManager";

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AuthGate>
      <main
        id="contenu"
        tabIndex={-1}
        className="mx-auto min-h-dvh w-full max-w-md pb-32 pt-12"
      >
        {children}
      </main>
      <PushManager />
      <Suspense fallback={null}>
        <TabBar />
      </Suspense>
    </AuthGate>
  );
}