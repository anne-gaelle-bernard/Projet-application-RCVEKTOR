# RCVEKTOR

Application Android RCVEKTOR (Kotlin + Jetpack Compose) : onboarding, connexion, inscription et écran d'accueil, en français, anglais et espagnol.

## Installer l'application sur un téléphone Android

1. Sur le téléphone, ouvrez ce lien : **[Télécharger RCVEKTOR.apk](https://github.com/anne-gaelle-bernard/Projet-application-RCVEKTOR/raw/main/RCVEKTOR.apk)**
2. Ouvrez le fichier téléchargé.
3. Si Android bloque l'installation, touchez **Paramètres** et activez **Autoriser cette source**, puis revenez.
4. Touchez **Installer**. Si Play Protect affiche un avertissement, touchez **Plus de détails → Installer quand même** (l'APK est signé avec une clé de test).

## Recompiler l'APK (Windows)

```powershell
powershell -ExecutionPolicy Bypass -File .\build-apk.ps1
```

Le script installe au besoin le SDK Android dans `%USERPROFILE%\.androidbuild`, compile l'application et copie le résultat dans `RCVEKTOR.apk`.

## Structure

- `app/src/main/java/com/rcvektor/app/MainActivity.kt` : navigation, écrans Intro, Connexion et Inscription, composants partagés
- `app/src/main/java/com/rcvektor/app/HomeScreen.kt` : écran d'accueil et barre d'onglets
- `app/src/main/java/com/rcvektor/app/I18n.kt` : langues (FR / EN / ES) et sélecteur de langue
