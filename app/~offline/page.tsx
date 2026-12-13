import Link from "next/link";

export default function Offline() {
  return (
    <div className="flex flex-col gap-4 pt-6">
      <h1 className="font-display text-3xl leading-tight">Vous êtes hors ligne</h1>
      <p className="text-mute">
        Cette page n&apos;a pas encore été ouverte sur cet appareil, elle n&apos;est donc pas disponible sans connexion.
        Les pages que vous avez déjà consultées, et vos documents synchronisés, restent accessibles.
      </p>
      <Link href="/" className="flex h-[52px] items-center justify-center rounded-2xl bg-brand text-base font-semibold text-white">
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
