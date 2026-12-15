# MindDoc

MindDoc aide une famille à suivre les dates d'expiration des documents d'identité (passeport, carte d'identité, permis, titre de séjour, visa…) et à être prévenue avant qu'il ne soit trop tard.

- suivi par personne, avec statut vert / orange / rouge ;
- rappels calculés selon le type de document et export `.ics` vers l'agenda ;
- notifications push sur mobile (PWA installée) pour recevoir les rappels ;
- synchronisation Firebase entre les appareils de la famille ;
- application installable (PWA) et utilisable hors ligne ;
- import / export complet des données au format JSON ;
- aucun numéro de document n'est demandé ni stocké.

## Stack

- Next.js 16 (App Router, Turbopack, Cache Components) et React 19
- Firebase Authentication, Cloud Firestore et Cloud Messaging (FCM)
- Firebase Admin pour l'envoi planifié des rappels côté serveur
- Tailwind CSS 4
- Serwist pour le service worker (cache PWA + réception des notifications)
- Vitest pour les tests

## Démarrage

Prérequis : Node.js 22 ou plus récent (Node 24 recommandé, requis par Firebase Admin) et npm.

```bash
npm install
cp .env.example .env.local   # Windows : Copy-Item .env.example .env.local
```

Renseignez ensuite `.env.local` avec la configuration de votre application Web Firebase.

### Configurer Firebase

1. Créez un projet dans la [console Firebase](https://console.firebase.google.com/), puis ajoutez une application Web.
2. Copiez les valeurs `apiKey`, `authDomain`, `projectId` et `appId` dans `.env.local`.
3. Dans **Authentication > Méthodes de connexion**, activez :
   - **Google** ;
   - **E-mail/Mot de passe**, puis **Lien envoyé par e-mail**.
4. Dans **Authentication > Paramètres > Domaines autorisés**, ajoutez `localhost` et votre domaine de production.
5. Créez une base **Cloud Firestore** (mode production), puis déployez les règles et index :

```bash
npm run firebase:deploy
```

6. Facultatif mais recommandé en production : activez **App Check** avec reCAPTCHA v3, renseignez `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY`, vérifiez que l'application fonctionne, puis activez l'application des règles App Check dans la console.
7. Pour les notifications : dans **Paramètres du projet > Cloud Messaging**, générez une paire de clés **Certificats Web Push** et copiez la clé publique dans `NEXT_PUBLIC_FIREBASE_VAPID_KEY`. Renseignez aussi `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` (visible dans les paramètres de l'application Web).
8. Pour l'envoi automatique des rappels : créez un **compte de service** (Paramètres du projet > Comptes de service > Générer une nouvelle clé privée), collez le JSON dans `FIREBASE_SERVICE_ACCOUNT_KEY` (en local, vous pouvez plutôt définir `GOOGLE_APPLICATION_CREDENTIALS=chemin/vers/le-fichier.json`), définissez un `CRON_SECRET` aléatoire, puis déployez les index (`npm run firebase:indexes`) et les règles (`npm run firebase:rules`). Ne committez jamais le fichier de compte de service : les noms usuels sont ignorés par `.gitignore`.

Au premier déploiement, la CLI Firebase demande de vous connecter et de choisir le projet. Vous pouvez aussi lancer `npx firebase-tools@15 use --add` depuis le dossier du projet pour l'associer une fois pour toutes.

### Lancer l'application

```bash
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000).

## Variables d'environnement

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | oui | Clé Web Firebase |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | oui | Domaine Auth (souvent `projet.firebaseapp.com`) |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | oui | Identifiant du projet |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | oui | Identifiant de l'application Web |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | oui (push) | Sender ID FCM de l'application Web |
| `NEXT_PUBLIC_FIREBASE_VAPID_KEY` | oui (push) | Clé publique VAPID (Certificats Web Push) |
| `CRON_SECRET` | oui (cron) | Secret de l'en-tête `Authorization: Bearer …` du cron |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | oui (cron) | JSON du compte de service Firebase Admin (ou `GOOGLE_APPLICATION_CREDENTIALS` en local) |
| `REMINDER_TIMEZONE` | non | Fuseau des rappels (défaut `Europe/Paris`) |
| `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY` | non | Clé reCAPTCHA v3 pour App Check |
| `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN` | non | Jeton de debug App Check, en développement uniquement |
| `NEXT_PUBLIC_USE_EMULATORS` | non | `true` pour utiliser les émulateurs Auth + Firestore |

Le fichier `.env.example` sert de modèle. `.env.local` et les autres fichiers `.env*` ne sont jamais versionnés.

## Scripts

| Commande | Effet |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm start` | Serveur de production |
| `npm run lint` | ESLint |
| `npm run typecheck` | Vérification TypeScript |
| `npm test` | Tests unitaires |
| `npm run test:watch` | Tests en continu |
| `npm run firebase:emulators` | Émulateurs Auth + Firestore |
| `npm run firebase:rules` | Déploie `firestore.rules` |
| `npm run firebase:indexes` | Déploie `firestore.indexes.json` |
| `npm run firebase:deploy` | Déploie les règles et les index Firestore (dont l'index des rappels) |

Les commandes Firebase passent par `npx firebase-tools@15` : la première exécution télécharge la CLI, aucune dépendance lourde n'est ajoutée au projet. La CLI Firebase recommande Node 20, 22 ou 24 ; les émulateurs nécessitent aussi Java.

## Structure

```text
app/                 routes Next.js (accueil, famille, rappels, réglages…)
app/api/cron/        envoi planifié des rappels (Firebase Admin + FCM)
components/          composants partagés (navigation, formulaires, retours)
data/                accès Firestore, hooks temps réel, validation, erreurs
domain/              logique pure : dates, statuts, rappels, notifications
lib/                 Firebase, push, formatage, export ICS, téléchargement
firestore.rules      règles de sécurité et validation côté serveur
public/              icônes et fichiers statiques
vercel.json          planification du cron quotidien des rappels
```

Les calculs de dates et de statuts vivent dans `domain/` et sont testés sans Firebase. Les écritures Firestore passent par `data/repo.ts` ; les erreurs d'écriture sont affichées dans l'interface au lieu de rester dans la console.

## Modèle de données

Chaque compte possède sa propre famille :

```text
families/{uid}/people/{personId}
  id, firstName, isChild, color

families/{uid}/documents/{documentId}
  id, personId, type, issueDate?, expiryDate, nextReminderAt

families/{uid}/devices/{sha256(token)}
  token, platform, updatedAt
```

Les règles Firestore vérifient que l'utilisateur ne lit et n'écrit que dans sa propre famille, que les identifiants correspondent aux documents, et que les champs ont le bon type et le bon format. Les dates sont stockées au format `YYYY-MM-DD`, sans fuseau horaire. L'identifiant d'un appareil est l'empreinte SHA-256 de son jeton FCM : le jeton brut n'est jamais utilisé comme nom de document.

## Hors ligne et PWA

- Le service worker met en cache l'application et les pages principales.
- Firestore utilise un cache local persistant : les données déjà synchronisées restent consultables hors ligne.
- Les ajouts et suppressions ordinaires fonctionnent hors ligne et se synchronisent au retour du réseau.
- L'import d'une sauvegarde et la suppression totale exigent une connexion, pour éviter un état partiel difficile à récupérer.

## Notifications push

- **Activation** : Réglages > Notifications. L'appareil demande l'autorisation, obtient un jeton FCM et l'enregistre dans `families/{uid}/devices`. La déconnexion et la désactivation retirent l'appareil.
- **Service worker** : un seul service worker (Serwist, `app/sw.ts`) gère le cache PWA et les notifications push. Il n'y a pas de `firebase-messaging-sw.js` séparé : le worker affiche la notification en arrière-plan et ouvre `/rappels` au clic.
- **Mobile** : sur Android (Chrome/Edge/Samsung Internet), les notifications fonctionnent dans le navigateur ou la PWA installée. Sur iPhone/iPad, il faut **iOS 16.4 ou plus** et avoir ajouté MindDoc à l'écran d'accueil ; l'application affiche un message dédié sinon. HTTPS est obligatoire (hors `localhost`).
- **Envoi planifié** : `/api/cron/reminders` est appelé chaque jour à 07:00 UTC par Vercel Cron (`vercel.json`). La route sélectionne les documents dont `nextReminderAt <= aujourd'hui` (date locale calculée dans `REMINDER_TIMEZONE`, `Europe/Paris` par défaut), regroupe les rappels par famille, envoie un message FCM data-only aux appareils, supprime les jetons invalides et avance `nextReminderAt` au rappel suivant. Elle exige `Authorization: Bearer $CRON_SECRET`.
- **Tester** : utilisez « Envoyer une notification de test » dans Réglages, ou déclenchez le cron manuellement :

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://votre-domaine/api/cron/reminders
```

Le cron n'est pas limité à Vercel : tout planificateur (cron-job.org, GitHub Actions, etc.) peut appeler la même URL avec le bon en-tête. En développement, le service worker Serwist est désactivé (`npm run dev`) : testez les notifications sur un build de production (`npm run build && npm start`) ou sur un déploiement HTTPS.

## Sécurité

- Règles Firestore : accès limité au propriétaire, validation des champs, des identifiants et de la cohérence des dates ; les appareils push ne sont lisibles et modifiables que par leur propriétaire.
- Cron des rappels : protégé par `CRON_SECRET` (comparaison à temps constant) ; le compte de service Firebase Admin reste exclusivement côté serveur (`FIREBASE_SERVICE_ACCOUNT_KEY`, jamais préfixé `NEXT_PUBLIC_`).
- App Check (reCAPTCHA v3) peut être activé sans modifier le code : renseignez la clé, puis activez l'application dans la console.
- En-têtes de sécurité dans `next.config.ts` : CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP et HSTS en production.
- La CSP autorise les scripts inline nécessaires à Next.js (`'unsafe-inline'`) et les domaines Google/Firebase utilisés par Auth, Firestore et App Check. Si vous ajoutez un service externe, mettez la CSP à jour.

## Tests et CI

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Le workflow `.github/workflows/ci.yml` exécute ces quatre commandes sur chaque push et pull request.

## Déploiement

1. Déployez sur Vercel (ou tout hébergeur Node.js compatible Next.js).
2. Renseignez les variables `NEXT_PUBLIC_*` dans l'environnement de production.
3. Ajoutez le domaine de production dans Firebase Authentication et App Check.
4. Déployez les règles Firestore avec `npm run firebase:deploy` après toute modification.

## Dépannage

- **« Configuration requise »** : `.env.local` est absent, incomplet ou contient une valeur vide. Copiez `.env.example`, renseignez les quatre variables Firebase obligatoires, puis redémarrez le serveur.
- **`permission-denied`** : les règles Firestore ne sont pas déployées ou ne correspondent pas au projet. Lancez `npm run firebase:rules`.
- **`auth/unauthorized-domain`** : ajoutez le domaine dans Authentication > Paramètres > Domaines autorisés.
- **Erreur App Check / 403** : vérifiez la clé reCAPTCHA, le domaine autorisé et, en local, le jeton de debug.
- **Import refusé hors ligne** : reconnectez-vous à Internet ; c'est volontaire.
- **Le service worker sert une ancienne version** : rechargez complètement l'application ; la révision change à chaque déploiement identifié par Git/CI.
- **Notifications « Non configurées »** : `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` ou `NEXT_PUBLIC_FIREBASE_VAPID_KEY` manque dans `.env.local` / l'environnement de production ; redémarrez ou redéployez après les avoir ajoutés (ce sont des variables de build).
- **Aucune notification sur iPhone/iPad** : vérifiez iOS 16.4+, l'installation via « Sur l'écran d'accueil » et l'ouverture depuis l'icône de l'application ; autorisez les notifications dans les réglages iOS.
- **Notifications bloquées** : l'autorisation a été refusée pour le site ; réautorisez-la dans les réglages du navigateur ou de l'application (sur iOS : Réglages > Notifications > MindDoc).
- **Cron en erreur 503** : `CRON_SECRET` ou `FIREBASE_SERVICE_ACCOUNT_KEY` est absent de l'environnement serveur.
- **Cron en erreur 500 (index manquant)** : déployez les index avec `npm run firebase:indexes` (index collection group sur `documents.nextReminderAt`).
