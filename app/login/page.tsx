
"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SignIn, ConfigError } from "@/components/AuthGate";
import { useAuth } from "@/components/AuthProvider";

export default function LoginPage() {
  const { user, loading, configError } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  return (
    <main id="contenu" className="flex min-h-dvh w-full items-center justify-center bg-sand px-5 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-10 flex items-center justify-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white">
            M
          </span>
          <span className="text-xl font-bold tracking-tight text-ink">
            MindDoc
          </span>
        </Link>

        <div className="rounded-3xl border border-ink/10 bg-white p-6 shadow-xl shadow-ink/5 sm:p-8">
          {loading ? (
            <div className="py-10 text-center">
              <p className="text-sm text-mute">
                Vérification de votre session…
              </p>
            </div>
          ) : user ? (
            <div className="py-10 text-center">
              <p className="text-sm text-mute">
                Ouverture de votre espace…
              </p>
            </div>
          ) : configError ? (
            <ConfigError message={configError} />
          ) : (
            <SignIn />
          )}
        </div>

        <p className="mt-6 text-center text-sm text-mute">
          <Link href="/" className="font-semibold text-brand hover:underline">
            ← Retour à l&apos;accueil
          </Link>
        </p>
      </div>
    </main>
  );
}
