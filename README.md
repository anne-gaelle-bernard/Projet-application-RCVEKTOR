# RCVEKTOR

Application RCVEKTOR pour **Android, iPhone et navigateur web** (Kotlin Multiplatform + Compose Multiplatform) : onboarding, connexion, inscription et écran d'accueil, en français, anglais et espagnol. Le même code d'interface sert aux trois plateformes.

## Version web (gratuite, iPhone et Android)

Ouvrez **[l'application web](https://anne-gaelle-bernard.github.io/Projet-application-RCVEKTOR/)** dans le navigateur du téléphone.

- **iPhone** : dans Safari, touchez **Partager → Sur l'écran d'accueil**. L'icône RCVEKTOR apparaît et l'app s'ouvre en plein écran. Nécessite iOS 18.2 ou plus récent.
- **Android** : dans Chrome, menu **⋮ → Ajouter à l'écran d'accueil**.

La version web est reconstruite et publiée automatiquement sur GitHub Pages à chaque push (`.github/workflows/web.yml`).

## Installer sur Android

1. Sur le téléphone, ouvrez : **[Télécharger RCVEKTOR.apk](https://github.com/anne-gaelle-bernard/Projet-application-RCVEKTOR/raw/main/RCVEKTOR.apk)**
2. Ouvrez le fichier téléchargé.
3. Si Android bloque l'installation, touchez **Paramètres**, activez **Autoriser cette source**, puis revenez.
4. Touchez **Installer**. Si Play Protect affiche un avertissement : **Plus de détails → Installer quand même** (l'APK est signé avec une clé de test).

## Installer sur iPhone (depuis un PC Windows)

L'application iPhone est construite automatiquement par GitHub à chaque push (onglet **Actions**). Elle n'est pas signée : on la signe avec son propre identifiant Apple grâce à **Sideloadly** (gratuit).

1. Sur le PC, installez **iTunes** et **iCloud** depuis le site d'Apple (pas les versions du Microsoft Store), puis **[Sideloadly](https://sideloadly.io)**.
2. Téléchargez **[RCVEKTOR-iphone.ipa](https://github.com/anne-gaelle-bernard/Projet-application-RCVEKTOR/releases/download/iphone-latest/RCVEKTOR-iphone.ipa)**.
3. Branchez l'iPhone en USB, déverrouillez-le et touchez **Se fier à cet ordinateur**.
4. Dans Sideloadly, glissez le fichier `.ipa`, saisissez votre identifiant Apple, cliquez sur **Start**.
5. Sur l'iPhone :
   - **Réglages → Confidentialité et sécurité → Mode développeur** : activez-le (l'iPhone redémarre).
   - **Réglages → Général → VPN et gestion de l'appareil** : touchez votre identifiant Apple puis **Faire confiance**.
6. Ouvrez **RCVEKTOR** depuis l'écran d'accueil.

Avec un identifiant Apple gratuit, l'application expire au bout de **7 jours** : relancez simplement l'étape 4 (Sideloadly peut le faire automatiquement). Avec un compte Apple Developer (99 $/an), elle peut passer par TestFlight puis l'App Store.

## Recompiler l'APK Android (Windows)

```powershell
powershell -ExecutionPolicy Bypass -File .\build-apk.ps1
```

Le script installe au besoin le SDK Android dans `%USERPROFILE%\.androidbuild`, compile l'application et copie le résultat dans `RCVEKTOR.apk`.

## Structure

- `shared/src/commonMain/kotlin/com/rcvektor/app/` : toute l'interface, commune à Android et iPhone
  - `App.kt` : navigation, écrans Intro, Connexion et Inscription, composants partagés
  - `HomeScreen.kt` : écran d'accueil et barre d'onglets
  - `I18n.kt` : langues (FR / EN / ES) et sélecteur de langue
  - `Platform.kt`, `Toast.kt` : réglages enregistrés, langue du téléphone, messages
- `shared/src/commonMain/composeResources/drawable/` : logo et photo de la voiture
- `shared/src/androidMain`, `shared/src/iosMain`, `shared/src/wasmJsMain` : petites parties propres à chaque plateforme (la page web et ses icônes sont dans `wasmJsMain/resources`)
- `app/` : application Android (point d'entrée `MainActivity`)
- `iosApp/` : application iPhone (projet Xcode décrit par `project.yml`, point d'entrée `iOSApp.swift`)
- `.github/workflows/ios.yml` : construction de l'application iPhone sur un Mac de GitHub
- `.github/workflows/web.yml` : construction et publication de la version web

Pour tester la version web sur le PC : `gradlew.bat :shared:wasmJsBrowserDevelopmentRun`
