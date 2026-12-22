# RCVEKTOR

Application RCVEKTOR pour **iPhone, Android et navigateur web**, écrite en **React Native + TypeScript** avec **Expo**. Un seul code sert aux trois plateformes : onboarding, connexion, inscription, validation de l'e-mail, mot de passe oublié et écran d'accueil, en français, anglais et espagnol.

## Télécharger l'application

Les applications sont reconstruites automatiquement par GitHub à chaque push sur `main` (onglet **Actions**).

| Plateforme | Fichier |
|---|---|
| Android | [RCVEKTOR.apk](https://github.com/anne-gaelle-bernard/Projet-application-RCVEKTOR/releases/download/android-latest/RCVEKTOR.apk) |
| iPhone | [RCVEKTOR-iphone.ipa](https://github.com/anne-gaelle-bernard/Projet-application-RCVEKTOR/releases/download/iphone-latest/RCVEKTOR-iphone.ipa) |
| Simulateur iPhone | [RCVEKTOR-simulator.zip](https://github.com/anne-gaelle-bernard/Projet-application-RCVEKTOR/releases/download/iphone-latest/RCVEKTOR-simulator.zip) |
| Web | [anne-gaelle-bernard.github.io/Projet-application-RCVEKTOR](https://anne-gaelle-bernard.github.io/Projet-application-RCVEKTOR/) (GitHub Pages à activer : Settings → Pages → Source : GitHub Actions) |

### Android

1. Sur le téléphone, ouvrez le lien **RCVEKTOR.apk** ci-dessus.
2. Ouvrez le fichier téléchargé. Si Android bloque l'installation : **Paramètres → Autoriser cette source**.
3. Touchez **Installer**. Si Play Protect avertit : **Plus de détails → Installer quand même** (l'APK est signé avec une clé de test).

### iPhone (depuis un PC Windows)

L'application iPhone n'est pas signée : on la signe avec son propre identifiant Apple grâce à **Sideloadly** (gratuit).

1. Sur le PC, installez **iTunes** et **iCloud** depuis le site d'Apple (pas les versions du Microsoft Store), puis **[Sideloadly](https://sideloadly.io)**.
2. Téléchargez **RCVEKTOR-iphone.ipa**.
3. Branchez l'iPhone en USB, déverrouillez-le et touchez **Se fier à cet ordinateur**.
4. Dans Sideloadly, glissez le fichier `.ipa`, saisissez votre identifiant Apple, cliquez sur **Start**.
5. Sur l'iPhone :
   - **Réglages → Confidentialité et sécurité → Mode développeur** : activez-le (l'iPhone redémarre).
   - **Réglages → Général → VPN et gestion de l'appareil** : touchez votre identifiant Apple puis **Faire confiance**.

Avec un identifiant Apple gratuit, l'application expire au bout de **7 jours** : relancez l'étape 4.

### Simulateur iPhone (sans iPhone ni Mac)

Le build GitHub lance aussi l'application dans un simulateur iPhone et publie des captures d'écran avec la version. Pour l'utiliser vous-même : créez un compte gratuit sur **[appetize.io](https://appetize.io)** puis envoyez-y **RCVEKTOR-simulator.zip**.

## Installer sur un vrai iPhone (EAS Build)

Il faut un compte Apple Developer (99 €/an) et un compte Expo.

```bash
npx eas-cli login                                        # compte Expo
npx eas-cli device:create                                # enregistre ton iPhone (QR code à scanner)
npx eas-cli build --platform ios --profile preview       # .ipa installable sur les iPhone enregistrés
```

À la fin, Expo donne un lien et un QR code : ouvre-le sur l'iPhone pour installer l'app.
Autres profils (`eas.json`) : `simulator` (simulateur iPhone), `production` (App Store). Android : `--platform android --profile preview` donne un APK.

## Comptes et base de données (Firebase)

Les comptes utilisent **Firebase Authentication**. Les informations du compte (nom du pilote, langue, date d'inscription) sont enregistrées dans **Cloud Firestore**, dans un document `users/{uid}` par pilote. Tout est gratuit (formule Spark).

1. [console.firebase.google.com](https://console.firebase.google.com) → **Ajouter un projet** (`RCVEKTOR`).
2. **Authentication → Commencer → Sign-in method → Adresse e-mail/Mot de passe** : activez.
3. **Firestore Database → Créer une base de données** → mode **production**, emplacement `eur3 (europe-west)`.
4. **Firestore Database → Règles** : collez le contenu de [`firestore.rules`](firestore.rules) puis **Publier** (chaque pilote ne peut lire et modifier que son propre profil).
5. **Paramètres du projet → Général → Vos applications → `</>` (Web)** : enregistrez une app, puis copiez les valeurs de `firebaseConfig` dans [`src/lib/firebaseConfig.ts`](src/lib/firebaseConfig.ts).

Ces valeurs ne sont pas secrètes : ce sont les règles de `firestore.rules` qui protègent les données.

### Prochaine course

La carte **Prochaine course** de l'accueil et l'onglet **Courses** (calendrier, en direct, résultats) lisent la collection `races` de Firestore et affiche la première course à venir (compte à rebours « J – N » calculé). Pour ajouter une course : **Firestore Database → Démarrer une collection** `races`, puis un document par course avec les champs :

| Champ | Type | Exemple |
|---|---|---|
| `name` | string | `Grand Prix de Lyon` |
| `date` | timestamp | 6 déc. 2026 à 09:30 |
| `heat` | string (facultatif) | `3` |
| `place` | string (facultatif) | `Saint-Priest` |
| `podium` | array de strings (facultatif, après la course) | `Léa`, `Tom`, `Sam` (vainqueur en premier) |

Une course est affichée « En direct » pendant 8 heures après son heure de départ.

Chaque pilote peut aussi ajouter ses propres entrées depuis le calendrier (bouton **Ajouter le …** sous la semaine) : séance de roulage, course ou autre événement, avec heure et lieu. Elles sont gardées sur le téléphone et supprimables d'un appui sur la corbeille.

Tout le monde peut lire le calendrier ; seule la console Firebase peut le modifier.

## Développer

Prérequis : [Node.js](https://nodejs.org) 22 ou plus récent.

```bash
npm install
npx expo start        # puis "a" (Android), "w" (web), ou scannez le QR code avec Expo Go
npx tsc --noEmit      # vérification TypeScript
```

Les dossiers natifs `android/` et `ios/` ne sont pas dans le dépôt : Expo les génère (`npx expo prebuild`) à partir de `app.json`.

## Structure

```
index.ts                  point d'entrée
app.json                  nom, icônes, identifiants (com.rcvektor.app), écran de démarrage
assets/                   logo, photo de la voiture, icônes
src/
  App.tsx                 navigation entre les écrans, session enregistrée, bouton retour Android
  theme.ts                couleurs RCVEKTOR
  screens/
    IntroScreen.tsx       écran d'accueil (logo animé)
    AuthScreens.tsx       connexion, inscription, mot de passe oublié, validation de l'e-mail
    HomeScreen.tsx        page d'accueil, cartes, statistiques, barre d'onglets
    RacesScreen.tsx       onglet Courses : calendrier de la semaine, courses en direct, résultats et podium
    GarageScreen.tsx      onglet Garage : ma voiture, plein écran, fiches de réglages en photo, ratio, pièces
    ProfileScreen.tsx     mon compte : infos du compte, nom du pilote, langue, mot de passe
  components/
    ui.tsx                boutons, champs, mises en page communes
    cards.tsx             cartes, photo de la voiture, petits boutons (accueil + garage)
    LanguageSwitch.tsx    sélecteur FR / EN / ES
    RatioCalculator.tsx   calcul du ratio de transmission : couronne ÷ pignon (page Garage)
    AddEventSheet.tsx     formulaire d'ajout au calendrier (séance, course, événement)
    SheetPhotos.tsx       fiches de réglages du Garage : prendre en photo, consulter, supprimer
    PhotoCarousel.tsx     photos de la voiture à faire glisser (Garage + plein écran)
    Toast.tsx             messages en bas de l'écran
  lib/
    firebase.ts           connexion à Firebase (web) ; firebase.native.ts pour iPhone et Android
    firebaseConfig.ts     identifiants du projet Firebase
    auth.ts               comptes (inscription, connexion, e-mails)
    profile.ts            profil du pilote dans Firestore
    events.ts             séances, courses et événements ajoutés par le pilote (gardés sur le téléphone)
    races.ts              calendrier des courses dans Firestore (carte Prochaine course)
    sheetPhoto.ts         photos des fiches de réglages, gardées sur le téléphone
    carPhoto.ts           photos de la voiture ajoutées par le pilote (bouton + du garage)
    photoFile.ts          copie de la photo (web) ; photoFile.native.ts pour iPhone et Android
    i18n.ts               langues
    storage.ts            réglages enregistrés sur l'appareil
  types/                  déclarations TypeScript complémentaires
firestore.rules           règles de sécurité de la base de données
.github/workflows/
  android.yml             construit l'APK Android
  ios.yml                 construit l'app iPhone et la lance dans le simulateur
  web.yml                 publie la version web sur GitHub Pages
```
