
import { Footer } from "@/components/Footer";
import { GuestOnly } from "@/components/GuestOnly";
import Link from "next/link";

const features = [
  {
    number: "01",
    title: "Tous vos documents au même endroit",
    description:
      "Regroupez les documents importants de chaque membre de votre famille dans un espace unique.",
  },
  {
    number: "02",
    title: "Anticipez les expirations",
    description:
      "Visualisez les dates d'expiration et repérez rapidement les documents à renouveler.",
  },
  {
    number: "03",
    title: "Recevez des rappels",
    description:
      "Activez les notifications pour être averti à l'approche d'une échéance importante.",
  },
  {
    number: "04",
    title: "Suivez toute la famille",
    description:
      "Gérez les documents de vos proches depuis un seul compte, sur vos différents appareils.",
  },
];

export default function HomePage() {
  return (
    <GuestOnly>
      <main id="contenu" className="min-h-dvh overflow-hidden bg-sand text-ink">
        {/* Navigation */}
        <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white">
              M
            </span>
            <span className="text-xl font-bold tracking-tight">MindDoc</span>
          </Link>

          <Link
            href="/login"
            className="rounded-full border border-ink/15 px-5 py-2.5 text-sm font-semibold transition hover:border-brand hover:text-brand"
          >
            Se connecter
          </Link>
        </header>

        {/* Hero */}
        <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-12 lg:grid-cols-2 lg:px-10 lg:pb-32 lg:pt-20">
          <div>
            <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-brand/10 px-4 py-2 text-sm font-semibold text-brand">
              <span className="h-2 w-2 rounded-full bg-brand" />
              La tranquillité pour vos documents
            </span>

            <h1 className="max-w-2xl font-display text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
              Vos documents importants.
              <span className="text-brand"> Toujours sous contrôle.</span>
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-mute">
              Carte d&apos;identité, passeport, permis de conduire…
              MindDoc vous aide à centraliser les documents de votre famille,
              suivre leurs dates d&apos;expiration et anticiper les renouvellements.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/login"
                className="rounded-full bg-brand px-7 py-4 font-semibold text-white shadow-lg shadow-brand/20 transition hover:-translate-y-0.5 hover:bg-brand/90"
              >
                Accéder à mon espace
                <span className="ml-2">→</span>
              </Link>
              <a
                href="#fonctionnalites"
                className="rounded-full px-5 py-4 text-sm font-semibold text-ink transition hover:text-brand"
              >
                Découvrir MindDoc
              </a>
            </div>

            <p className="mt-6 text-sm text-mute">
              Simple à utiliser · Pensé pour toute la famille
            </p>
          </div>

          {/* Aperçu illustratif */}
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-brand/10 blur-3xl" />
            <div className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-amber-200/30 blur-3xl" />

            <div className="relative rounded-[2rem] border border-ink/10 bg-white p-6 shadow-2xl shadow-ink/10 sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-mute">Votre espace familial</p>
                  <h2 className="mt-1 text-2xl font-bold">Bonjour 👋</h2>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand/10 text-xl">
                  👨‍👩‍👧‍👦
                </div>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-brand/5 p-4">
                  <p className="text-sm text-mute">Documents suivis</p>
                  <p className="mt-2 text-3xl font-bold text-brand">08</p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-4">
                  <p className="text-sm text-mute">À surveiller</p>
                  <p className="mt-2 text-3xl font-bold text-amber-600">02</p>
                </div>
              </div>

              <div className="mt-7">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-bold">Prochaines échéances</h3>
                  <span className="text-xs font-semibold text-brand">Exemple</span>
                </div>

                {[
                  {
                    name: "Passeport",
                    person: "Membre de la famille",
                    date: "Dans 18 jours",
                    color: "bg-amber-400",
                  },
                  {
                    name: "Carte d'identité",
                    person: "Membre de la famille",
                    date: "Dans 45 jours",
                    color: "bg-amber-400",
                  },
                  {
                    name: "Permis de conduire",
                    person: "Membre de la famille",
                    date: "En règle",
                    color: "bg-emerald-500",
                  },
                ].map((doc) => (
                  <div
                    key={doc.name}
                    className="flex items-center justify-between border-t border-ink/5 py-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className={`h-2.5 w-2.5 rounded-full ${doc.color}`} />
                      <div>
                        <p className="font-semibold">{doc.name}</p>
                        <p className="text-xs text-mute">{doc.person}</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-mute">
                      {doc.date}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-brand/5 p-4">
                <span className="text-xl">🔔</span>
                <p className="text-sm leading-5 text-ink">
                  <strong>Un rappel au bon moment.</strong>
                  <br />
                  Anticipez vos renouvellements.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Fonctionnalités */}
        <section
          id="fonctionnalites"
          className="bg-white px-6 py-24 lg:px-10"
        >
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <span className="text-sm font-bold uppercase tracking-widest text-brand">
                Votre quotidien simplifié
              </span>
              <h2 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
                Ne laissez plus une date d&apos;expiration vous surprendre.
              </h2>
              <p className="mt-5 text-lg leading-8 text-mute">
                MindDoc vous donne une vision claire des documents de votre
                famille et des échéances à venir.
              </p>
            </div>

            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => (
                <article
                  key={feature.number}
                  className="rounded-3xl border border-ink/10 p-7 transition hover:-translate-y-1 hover:border-brand/30 hover:shadow-xl hover:shadow-ink/5"
                >
                  <span className="text-sm font-bold text-brand">
                    {feature.number}
                  </span>
                  <h3 className="mt-8 text-xl font-bold">{feature.title}</h3>
                  <p className="mt-4 text-sm leading-7 text-mute">
                    {feature.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Confidentialité */}
        <section className="px-6 py-24 lg:px-10">
          <div className="mx-auto flex max-w-7xl flex-col gap-8 rounded-[2rem] bg-ink px-8 py-12 text-white sm:px-12 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="text-sm font-bold uppercase tracking-widest text-emerald-300">
                Confidentialité
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold sm:text-4xl">
                Vos informations personnelles restent sous votre contrôle.
              </h2>
              <p className="mt-5 leading-7 text-white/65">
                MindDoc suit les informations nécessaires à la gestion des
                échéances. Aucun numéro de document n&apos;est nécessaire pour
                utiliser le service.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-2xl bg-white/10 px-5 py-4">
              <span className="text-2xl">🔒</span>
              <span className="text-sm font-semibold">
                Pas de numéro de document à enregistrer
              </span>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="px-6 pb-24 text-center">
          <h2 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
            Prêt à mieux organiser vos documents ?
          </h2>
          <p className="mx-auto mt-5 max-w-xl leading-7 text-mute">
            Retrouvez vos échéances importantes et gérez les documents de votre
            famille depuis un seul espace.
          </p>
          <Link
            href="/login"
            className="mt-8 inline-flex rounded-full bg-brand px-8 py-4 font-semibold text-white shadow-lg shadow-brand/20 transition hover:-translate-y-0.5 hover:bg-brand/90"
          >
            Accéder à MindDoc →
          </Link>
        </section>
        <Footer className="mt-4 py-3" />
      </main>
    </GuestOnly>
  );
}
