// "use client";
// import { useEffect, useState } from "react";
// import { clearWriteError } from "@/data/errors";
// import { AccountBar } from "./AccountBar";
// import { useAuth } from "./AuthProvider";
// import { Feedback } from "./Feedback";
// import { WriteErrorBanner } from "./WriteErrorBanner";
// import { btnOutline, btnPrimary } from "./ui";

// const AUTH_MESSAGES: Record<string, string> = {
//   "auth/operation-not-allowed":
//     "Ce mode de connexion n'est pas activé dans Firebase (Authentication, Méthode de connexion). Pour l'e-mail : activez « E-mail/Mot de passe », puis « Lien envoyé par e-mail ».",
//   "auth/captcha-check-failed": "Vérification anti-robot refusée. Rechargez la page et réessayez.",
//   "auth/unauthorized-continue-uri":
//     "Ce domaine n'est pas autorisé : ajoutez-le dans Authentication, Paramètres, Domaines autorisés.",
//   "auth/unauthorized-domain":
//     "Ce domaine n'est pas autorisé : ajoutez-le dans Authentication, Paramètres, Domaines autorisés.",
//   "auth/quota-exceeded":
//     "Limite d'envoi atteinte (5 e-mails de connexion par jour avec le plan gratuit). Réessayez demain ou utilisez une autre méthode.",
//   "auth/too-many-requests": "Trop de tentatives. Patientez quelques minutes.",
//   "auth/network-request-failed": "Pas de connexion internet. Réessayez.",
//   "auth/invalid-email": "Adresse e-mail invalide.",
//   "auth/missing-email":
//     "Impossible de retrouver l'adresse utilisée pour ce lien. Rouvrez le lien depuis votre boîte mail, ou connectez-vous normalement.",
//   "auth/invalid-action-code": "Ce lien a expiré ou a déjà été utilisé. Demandez-en un nouveau.",
//   "auth/expired-action-code": "Ce lien a expiré. Demandez-en un nouveau.",
//   "auth/popup-closed-by-user": "Fenêtre de connexion fermée avant la fin.",
//   "auth/cancelled-popup-request": "Fenêtre de connexion fermée avant la fin.",
//   "auth/popup-blocked": "Le navigateur a bloqué la fenêtre de connexion : autorisez les popups pour ce site.",
// };
// const explain = (code?: string) =>
//   (code && AUTH_MESSAGES[code]) || `La connexion a échoué${code ? ` (${code})` : ""}. Réessayez.`;

// type Status = { kind: "info" | "success" | "error"; text: string } | null;

// function GoogleButton() {
//   const { signInGoogle } = useAuth();
//   const [busy, setBusy] = useState(false);
//   const [status, setStatus] = useState<Status>(null);

//   return (
//     <div className="flex flex-col gap-2">
//       <button
//         type="button"
//         className={`${btnPrimary} disabled:opacity-60`}
//         disabled={busy}
//         onClick={async () => {
//           setBusy(true);
//           setStatus({ kind: "info", text: "Ouverture de la fenêtre Google…" });
//           try {
//             await signInGoogle();
//             setStatus({ kind: "success", text: "Connecté avec Google." });
//           } catch (e) {
//             setStatus({ kind: "error", text: explain((e as { code?: string }).code) });
//           } finally {
//             setBusy(false);
//           }
//         }}
//       >
//         {busy ? "Connexion en cours…" : "Continuer avec Google"}
//       </button>
//       <Feedback status={status} />
//     </div>
//   );
// }

// function EmailForm() {
//   const { sendLink } = useAuth();
//   const [email, setEmail] = useState("");
//   const [sent, setSent] = useState(false);
//   const [busy, setBusy] = useState(false);
//   const [status, setStatus] = useState<Status>(null);

//   async function submit(e: React.FormEvent) {
//     e.preventDefault();
//     setBusy(true);
//     setStatus({ kind: "info", text: `Envoi du lien à ${email}…` });
//     try {
//       await sendLink(email.trim());
//       setSent(true);
//       setStatus({
//         kind: "success",
//         text: `Lien envoyé à ${email.trim()}. Ouvrez votre messagerie sur cet appareil et cliquez sur le lien (regardez aussi les courriers indésirables).`,
//       });
//     } catch (err) {
//       setStatus({ kind: "error", text: explain((err as { code?: string }).code) });
//     } finally {
//       setBusy(false);
//     }
//   }

//   return (
//     <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl bg-sand p-4">
//       <label htmlFor="em" className="text-[13px] font-semibold uppercase tracking-wider text-mute">Par e-mail</label>
//       <input id="em" name="email" type="email" inputMode="email" autoComplete="email" required
//         value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.fr"
//         className="h-12 rounded-xl border-[1.5px] border-line bg-white px-3 text-base" />
//       <button type="submit" disabled={busy} className={`${btnOutline} disabled:opacity-60`}>
//         {busy ? "Envoi en cours…" : sent ? "Renvoyer le lien" : "Recevoir un lien de connexion"}
//       </button>
//       <Feedback status={status} />
//     </form>
//   );
// }

// export function SignIn() {
//   const { linkError } = useAuth();
//   return (
//     <div className="flex flex-col gap-4 pt-6">
//       <h1 className="font-display text-3xl leading-tight">Connexion</h1>
//       <p className="text-mute">
//         Connectez-vous pour retrouver vos documents sur tous vos appareils. Nous ne stockons jamais les numéros de documents.
//       </p>
//       {linkError && <Feedback status={{ kind: "error", text: explain(linkError) }} />}
//       <GoogleButton />
//       <EmailForm />
//       <p className="text-[13px] text-mute">
//         Toute la famille doit se connecter avec le même compte pour retrouver les mêmes données.
//       </p>
//     </div>
//   );
// }

// export function ConfigError({ message }: { message: string }) {
//   return (
//     <div className="flex flex-col gap-4 pt-6">
//       <h1 className="font-display text-3xl leading-tight">Configuration requise</h1>
//       <p className="text-mute">
//         L&apos;application ne peut pas joindre Firebase tant que sa configuration est incomplète.
//       </p>
//       <Feedback status={{ kind: "error", text: message }} />
//       <p className="text-[13px] text-mute">
//         Consultez le README et le fichier .env.example, puis redémarrez le serveur.
//       </p>
//     </div>
//   );
// }

// function SyncErrorBanner({ code }: { code: string }) {
//   const text =
//     code === "permission-denied"
//       ? "Firestore refuse l'accès : les règles de sécurité ne sont pas déployées (ou ne correspondent pas). Lancez la commande npm run firebase:rules, puis réessayez."
//       : `Impossible de joindre la base de données (${code}). Vérifiez que Firestore est créé dans la console Firebase et que .env.local est correct, puis redémarrez le serveur.`;
//   return (
//     <div className="mb-4">
//       <Feedback status={{ kind: "error", text }} />
//     </div>
//   );
// }

// /**
//  * `children` est toujours rendu (masqué tant qu'on n'est pas connecté) : Next.js doit pouvoir
//  * atteindre la page lors du rendu serveur pour valider la navigation instantanée.
//  * Les pages ne lisent Firestore que si un utilisateur est connecté.
//  */
// export function AuthGate({ children }: { children: React.ReactNode }) {
//   const { user, loading, syncError, notice, configError } = useAuth();
//   const uid = user?.uid;

//   // Une erreur d'écriture ne doit pas survivre à un changement de compte.
//   useEffect(() => {
//     clearWriteError();
//   }, [uid]);

//   return (
//     <div className="mx-auto w-full max-w-md px-5 pt-8">
//       {configError && <ConfigError message={configError} />}
//       {!configError && loading && <p className="text-mute">Connexion…</p>}
//       {!configError && !loading && !user && <SignIn />}
//       <div hidden={!user}>
//         {user && <AccountBar />}
//         {user && notice && <div className="mb-4"><Feedback status={{ kind: "success", text: notice }} /></div>}
//         {user && syncError && <SyncErrorBanner code={syncError} />}
//         {user && <WriteErrorBanner />}
//         {/* Remonte les pages au changement de compte : aucun formulaire ne doit survivre à une déconnexion. */}
//         <div key={user?.uid ?? "anonyme"}>{children}</div>
//       </div>
//     </div>
//   );
// }

"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { clearWriteError } from "@/data/errors";
import { AccountBar } from "./AccountBar";
import { useAuth } from "./AuthProvider";
import { Feedback } from "./Feedback";
import { WriteErrorBanner } from "./WriteErrorBanner";
import { btnOutline, btnPrimary } from "./ui";

/* ---------- Messages d'erreur ---------- */

const WRONG_DOMAIN =
  "Ce domaine n'est pas autorisé : ajoutez-le dans Authentication, Paramètres, Domaines autorisés.";
const POPUP_CLOSED = "Fenêtre de connexion fermée avant la fin.";

const AUTH_MESSAGES: Record<string, string> = {
  "auth/operation-not-allowed":
    "Ce mode de connexion n'est pas activé dans Firebase (Authentication, Méthode de connexion). Pour l'e-mail : activez « E-mail/Mot de passe », puis « Lien envoyé par e-mail ».",
  "auth/captcha-check-failed": "Vérification anti-robot refusée. Rechargez la page et réessayez.",
  "auth/unauthorized-continue-uri": WRONG_DOMAIN,
  "auth/unauthorized-domain": WRONG_DOMAIN,
  "auth/quota-exceeded":
    "Limite d'envoi atteinte (5 e-mails de connexion par jour avec le plan gratuit). Réessayez demain ou utilisez une autre méthode.",
  "auth/too-many-requests": "Trop de tentatives. Patientez quelques minutes.",
  "auth/network-request-failed": "Pas de connexion internet. Réessayez.",
  "auth/invalid-email": "Adresse e-mail invalide.",
  "auth/missing-email":
    "Impossible de retrouver l'adresse utilisée pour ce lien. Rouvrez le lien depuis votre boîte mail, ou connectez-vous normalement.",
  "auth/invalid-action-code": "Ce lien a expiré ou a déjà été utilisé. Demandez-en un nouveau.",
  "auth/expired-action-code": "Ce lien a expiré. Demandez-en un nouveau.",
  "auth/popup-closed-by-user": POPUP_CLOSED,
  "auth/cancelled-popup-request": POPUP_CLOSED,
  "auth/popup-blocked": "Le navigateur a bloqué la fenêtre de connexion : autorisez les popups pour ce site.",
};

const explain = (code?: string) =>
  (code && AUTH_MESSAGES[code]) || `La connexion a échoué${code ? ` (${code})` : ""}. Réessayez.`;

const errorStatus = (error: unknown) =>
  ({ kind: "error", text: explain((error as { code?: string }).code) }) as const;

type Status = { kind: "info" | "success" | "error"; text: string } | null;

/* ---------- Connexion ---------- */

function GoogleButton() {
  const { signInGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  async function signIn() {
    setBusy(true);
    setStatus({ kind: "info", text: "Ouverture de la fenêtre Google…" });
    try {
      await signInGoogle();
      setStatus({ kind: "success", text: "Connecté avec Google." });
    } catch (error) {
      setStatus(errorStatus(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" className={`${btnPrimary} disabled:opacity-60`} disabled={busy} onClick={signIn}>
        {busy ? "Connexion en cours…" : "Continuer avec Google"}
      </button>
      <Feedback status={status} />
    </div>
  );
}

function EmailForm() {
  const { sendLink } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const address = email.trim();
    setBusy(true);
    setStatus({ kind: "info", text: `Envoi du lien à ${address}…` });
    try {
      await sendLink(address);
      setSent(true);
      setStatus({
        kind: "success",
        text: `Lien envoyé à ${address}. Ouvrez votre messagerie sur cet appareil et cliquez sur le lien (regardez aussi les courriers indésirables).`,
      });
    } catch (error) {
      setStatus(errorStatus(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl bg-sand p-4">
      <label htmlFor="em" className="text-[13px] font-semibold uppercase tracking-wider text-mute">Par e-mail</label>
      <input
        id="em" name="email" type="email" inputMode="email" autoComplete="email" required
        value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.fr"
        className="h-12 rounded-xl border-[1.5px] border-line bg-white px-3 text-base"
      />
      <button type="submit" disabled={busy} className={`${btnOutline} disabled:opacity-60`}>
        {busy ? "Envoi en cours…" : sent ? "Renvoyer le lien" : "Recevoir un lien de connexion"}
      </button>
      <Feedback status={status} />
    </form>
  );
}

export function SignIn() {
  const { linkError } = useAuth();
  return (
    <div className="flex flex-col gap-4 pt-6">
      <h1 className="font-display text-3xl leading-tight">Connexion</h1>
      <p className="text-mute">
        Connectez-vous pour retrouver vos documents sur tous vos appareils. Nous ne stockons jamais les numéros de documents.
      </p>
      {linkError && <Feedback status={{ kind: "error", text: explain(linkError) }} />}
      <GoogleButton />
      <EmailForm />
      <p className="text-[13px] text-mute">
        Toute la famille doit se connecter avec le même compte pour retrouver les mêmes données.
      </p>
    </div>
  );
}

export function ConfigError({ message }: { message: string }) {
  return (
    <div className="flex flex-col gap-4 pt-6">
      <h1 className="font-display text-3xl leading-tight">Configuration requise</h1>
      <p className="text-mute">
        L&apos;application ne peut pas joindre Firebase tant que sa configuration est incomplète.
      </p>
      <Feedback status={{ kind: "error", text: message }} />
      <p className="text-[13px] text-mute">
        Consultez le README et le fichier .env.example, puis redémarrez le serveur.
      </p>
    </div>
  );
}

/* ---------- Protection des pages ---------- */

function SyncErrorBanner({ code }: { code: string }) {
  const text =
    code === "permission-denied"
      ? "Firestore refuse l'accès : les règles de sécurité ne sont pas déployées (ou ne correspondent pas). Lancez la commande npm run firebase:rules, puis réessayez."
      : `Impossible de joindre la base de données (${code}). Vérifiez que Firestore est créé dans la console Firebase et que .env.local est correct, puis redémarrez le serveur.`;
  return (
    <div className="mb-4">
      <Feedback status={{ kind: "error", text }} />
    </div>
  );
}

/**
 * Redirige vers /login si personne n'est connecté.
 * `children` reste toujours rendu (masqué) : Next.js doit pouvoir atteindre la page lors du
 * rendu serveur pour valider la navigation instantanée.
 * Les pages ne lisent Firestore que si un utilisateur est connecté.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading, syncError, notice, configError } = useAuth();
  const router = useRouter();
  const uid = user?.uid;

  // Une erreur d'écriture ne doit pas survivre à un changement de compte.
  useEffect(() => {
    clearWriteError();
  }, [uid]);

  useEffect(() => {
    if (!configError && !loading && !user) {
      router.replace("/");
    }
  }, [configError, loading, user, router]);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col pt-8 px-5">
      {configError ? (
        <ConfigError message={configError} />
      ) : (
        !user && (
          <p role="status" className="text-mute">
            {loading ? "Connexion…" : "Redirection…"}
          </p>
        )
      )}

      <div className={user ? "flex flex-1 flex-col" : "hidden"}>
        {user && (
          <>
            <AccountBar />
            {notice && (
              <div className="mb-4">
                <Feedback status={{ kind: "success", text: notice }} />
              </div>
            )}
            {syncError && <SyncErrorBanner code={syncError} />}
            <WriteErrorBanner />
          </>
        )}
        {/* Remonte les pages au changement de compte : aucun formulaire ne doit survivre à une déconnexion. */}
        <div key={uid ?? "anonyme"} className="flex flex-1 flex-col">
          {children}
        </div>
      </div>
    </div>
  );
}