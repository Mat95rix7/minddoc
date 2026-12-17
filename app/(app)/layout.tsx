import { Suspense } from "react";
import { TabBar } from "@/components/TabBar";
import { AuthGate } from "@/components/AuthGate";
import { PushManager } from "@/components/PushManager";
import { Footer } from "@/components/Footer";
import { SwipeNav } from "@/components/SwipeNav";

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AuthGate>
      <main
        id="contenu"
        tabIndex={-1}
        className="mx-auto w-full flex flex-col min-h-dvh max-w-md pb-[calc(env(safe-area-inset-bottom)+5rem)] pt-[calc(env(safe-area-inset-top)+1rem)]"
      >
        {/* {children} */}
        <div className="flex-1">{children}</div>
        <Footer className="mt-4 py-3" />
      </main>
      <PushManager />
      <Suspense fallback={null}>
        <TabBar />
        <SwipeNav />
      </Suspense>
    </AuthGate>
  );
}