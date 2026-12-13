"use client";
import { useRef, useState } from "react";
import { toE164 } from "@/lib/phone";
import { AccountBar } from "./AccountBar";
import { useAuth } from "./AuthProvider";
import { btnOutline, btnPrimary } from "./ui";

const AUTH_MESSAGES: Record<string, string> = {
  "auth/operation-not-allowed":
    "Ce mode de connexion n'est pas activé dans Firebase (Authentication, Méthode de connexion). Pour l'e-mail : « Adresse e-mail/Mot de passe » puis « Lien envoyé par e-mail ». Pour le SMS : « Téléphone », et vérifiez la politique de régions.",
  "auth/billing-not-enabled":
    "Firebase n'envoie pas de SMS sans compte de facturation (plan Blaze). Activez-le, ou testez avec un numéro de test déclaré dans la console.",
  "auth/invalid-phone-number": "Numéro invalide. Exemple : 06 12 34 56 78.",
  "auth/invalid-verification-code": "Code incorrect. Vérifiez le SMS reçu.",
  "auth/code-expired": "Ce code a expiré. Demandez-en un nouveau.",
  "auth/missing-verification-code": "Demandez d'abord un code par SMS.",
  "auth/captcha-check-failed": "Vérification anti-robot refusée. Rechargez la page et réessayez.",
  "auth/unauthorized-continue-uri":
    "Ce domaine n'est pas autorisé : ajoutez-le dans Authentication, Paramètres, Domaines autorisés.",
  "auth/unauthorized-domain":
    "Ce domaine n'est pas autorisé : ajoutez-le dans Authentication, Paramètres, Domaines autorisés.",
  "auth/quota-exceeded":
    "Limite d'envoi atteinte (5 e-mails de connexion par jour avec le plan gratuit). Réessayez demain ou utilisez une autre méthode.",
  "auth/too-many-requests": "Trop de tentatives. Patientez quelques minutes.",
  "auth/network-request-failed": "Pas de connexion internet. Réessayez.",
  "auth/invalid-email": "Adresse e-mail invalide.",
  "auth/invalid-action-code": "Ce lien a expiré ou a déjà été utilisé. Demandez-en un nouveau.",
  "auth/expired-action-code": "Ce lien a expiré. Demandez-en un nouveau.",
  "auth/popup-closed-by-user": "Fenêtre de connexion fermée avant la fin.",
  "auth/cancelled-popup-request": "Fenêtre de connexion fermée avant la fin.",
  "auth/popup-blocked": "Le navigateur a bloqué la fenêtre de connexion : autorisez les popups pour ce site.",
};
const explain = (code?: string) =>
  (code && AUTH_MESSAGES[code]) || `La connexion a échoué${code ? ` (${code})` : ""}. Réessayez.`;

type Status = { kind: "info" | "success" | "error"; text: string } | null;

function Feedback({ status }: { status: Status }) {
  if (!status) return null;
  const style = {
    success: "bg-[#DFF1E7] text-[#175C39]",
    error: "bg-[#FADAD7] text-[#9A1F17]",
    info: "bg-white text-ink",
  }[status.kind];
  const icon = { success: "✓", error: "⚠", info: "…" }[status.kind];
  return (
    <p role={status.kind === "error" ? "alert" : "status"} className={`rounded-xl px-3 py-2.5 text-sm font-medium ${style}`}>
      <span aria-hidden="true" className="mr-1.5">{icon}</span>
      {status.text}
    </p>
  );
}

const maskPhone = (p: string) => (p.length > 6 ? `${p.slice(0, 3)} ••• ••${p.slice(-2)}` : p);

function GoogleButton() {
  const { signInGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  return (
    <div className="flex flex-col gap-2">
      <button
        className={`${btnPrimary} disabled:opacity-60`}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setStatus({ kind: "info", text: "Ouverture de la fenêtre Google…" });
          try {
            await signInGoogle();
            setStatus({ kind: "success", text: "Connecté avec Google." });
          } catch (e) {
            setStatus({ kind: "error", text: explain((e as { code?: string }).code) });
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Connexion en cours…" : "Continuer avec Google"}
      </button>
      <Feedback status={status} />
    </div>
  );
}

function SmsForm() {
  const { sendSms, confirmSms } = useAuth();
  const boxRef = useRef<HTMLDivElement>(null);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (!sent) {
        const number = toE164(phone);
        setStatus({ kind: "info", text: `Envoi du SMS au ${maskPhone(number)}…` });
        await sendSms(number, boxRef.current!);
        setSent(true);
        setStatus({ kind: "success", text: `SMS envoyé au ${maskPhone(number)}. Saisissez le code reçu (quelques secondes).` });
      } else {
        setStatus({ kind: "info", text: "Vérification du code…" });
        await confirmSms(code.trim());
        setStatus({ kind: "success", text: "Code validé : connexion réussie." });
      }
    } catch (err) {
      setStatus({ kind: "error", text: explain((err as { code?: string }).code) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl bg-sand p-4">
      <label htmlFor="ph" className="text-[13px] font-semibold uppercase tracking-wider text-mute">Par SMS</label>
      <input id="ph" type="tel" autoComplete="tel" required disabled={sent || busy} value={phone}
        onChange={(e) => setPhone(e.target.value)} placeholder="06 12 34 56 78"
        className="h-12 rounded-xl border-[1.5px] border-line bg-white px-3 text-base disabled:opacity-60" />
      {sent && (
        <input aria-label="Code reçu par SMS" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required
          value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code à 6 chiffres"
          className="h-12 rounded-xl border-[1.5px] border-line bg-white px-3 text-base tracking-widest" />
      )}
      <button type="submit" disabled={busy} className={`${btnOutline} disabled:opacity-60`}>
        {busy ? (sent ? "Vérification…" : "Envoi du SMS…") : sent ? "Valider le code" : "Recevoir un code par SMS"}
      </button>
      {sent && (
        <button type="button" disabled={busy} className="min-h-11 text-sm font-semibold text-brand"
          onClick={() => { setSent(false); setCode(""); setStatus(null); }}>
          Changer de numéro ou renvoyer le code
        </button>
      )}
      <Feedback status={status} />
      <div ref={boxRef} />
    </form>
  );
}

function EmailForm() {
  const { sendLink } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus({ kind: "info", text: `Envoi du lien à ${email}…` });
    try {
      await sendLink(email.trim());
      setSent(true);
      setStatus({
        kind: "success",
        text: `Lien envoyé à ${email.trim()}. Ouvrez votre messagerie sur cet appareil et cliquez sur le lien (regardez aussi les courriers indésirables).`,
      });
    } catch (err) {
      setStatus({ kind: "error", text: explain((err as { code?: string }).code) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl bg-sand p-4">
      <label htmlFor="em" className="text-[13px] font-semibold uppercase tracking-wider text-mute">Par e-mail</label>
      <input id="em" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
        placeholder="vous@exemple.fr" className="h-12 rounded-xl border-[1.5px] border-line bg-white px-3 text-base" />
      <button type="submit" disabled={busy} className={`${btnOutline} disabled:opacity-60`}>
        {busy ? "Envoi en cours…" : sent ? "Renvoyer le lien" : "Recevoir un lien de connexion"}
      </button>
      <Feedback status={status} />
    </form>
  );
}

function SignIn() {
  const { linkError } = useAuth();
  return (
    <div className="flex flex-col gap-4 pt-6">
      <h1 className="font-display text-3xl leading-tight">Connexion</h1>
      <p className="text-mute">
        Connectez-vous pour retrouver vos documents sur tous vos appareils. Nous ne stockons jamais les numéros de documents.
      </p>
      {linkError && <Feedback status={{ kind: "error", text: explain(linkError) }} />}
      <GoogleButton />
      {/* <SmsForm /> */}
      <EmailForm />
      <p className="text-[13px] text-mute">
        Toute la famille doit se connecter de la même façon (même compte Google, même numéro ou même e-mail) pour retrouver les mêmes données.
      </p>
    </div>
  );
}

function SyncErrorBanner({ code }: { code: string }) {
  const text =
    code === "permission-denied"
      ? "Firestore refuse l'accès : les règles de sécurité ne sont pas déployées (ou ne correspondent pas). Déployez firestore.rules depuis le dossier du projet, voir LISEZMOI-FIREBASE.md."
      : `Impossible de joindre la base de données (${code}). Vérifiez que Firestore est créé dans la console Firebase et que .env.local est correct, puis redémarrez le serveur.`;
  return (
    <div className="mb-4">
      <Feedback status={{ kind: "error", text }} />
    </div>
  );
}

/**
 * `children` est toujours rendu (masqué tant qu'on n'est pas connecté) : Next.js doit pouvoir
 * atteindre la page lors du rendu serveur pour valider la navigation instantanée.
 * Les pages ne lisent Firestore que si un utilisateur est connecté.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading, syncError, notice } = useAuth();
  return (
    <>
      {loading && <p className="text-mute">Connexion…</p>}
      {!loading && !user && <SignIn />}
      <div hidden={!user}>
        {user && <AccountBar />}
        {user && notice && <div className="mb-4"><Feedback status={{ kind: "success", text: notice }} /></div>}
        {user && syncError && <SyncErrorBanner code={syncError} />}
        {children}
      </div>
    </>
  );
}