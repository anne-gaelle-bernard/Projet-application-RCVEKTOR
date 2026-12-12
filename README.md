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

## Comptes (Firebase)

Les comptes utilisent **Firebase Authentication** (gratuit). Il faut la clé API Web du projet Firebase :

1. [console.firebase.google.com](https://console.firebase.google.com) → créez le projet → **Authentication → Sign-in method → Adresse e-mail/Mot de passe** : activez.
2. **Paramètres du projet → Général** : copiez la **Clé API Web** (`AIza...`).
3. Sur GitHub : **Settings → Secrets and variables → Actions → New repository secret**, nom `EXPO_PUBLIC_FIREBASE_API_KEY`, valeur : la clé. En local, mettez `EXPO_PUBLIC_FIREBASE_API_KEY=AIza...` dans un fichier `.env`.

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
  components/
    ui.tsx                boutons, champs, mises en page communes
    LanguageSwitch.tsx    sélecteur FR / EN / ES
    Toast.tsx             messages en bas de l'écran
  lib/
    auth.ts               comptes Firebase (inscription, connexion, e-mails)
    i18n.ts               langues
    storage.ts            réglages enregistrés sur l'appareil
.github/workflows/
  android.yml             construit l'APK Android
  ios.yml                 construit l'app iPhone et la lance dans le simulateur
  web.yml                 publie la version web sur GitHub Pages
```
