# E-mails RCVEKTOR (Firebase Authentication)

Modèles HTML aux couleurs de l'application pour les e-mails envoyés par Firebase :

| Fichier | E-mail | Langue |
|---|---|---|
| `verify-fr.html`, `verify-en.html`, `verify-es.html` | Validation de l'adresse e-mail | FR, EN, ES |
| `reset-fr.html`, `reset-en.html`, `reset-es.html` | Réinitialisation du mot de passe | FR, EN, ES |

Les objets des e-mails sont dans `subjects.txt`. L'application envoie chaque e-mail dans la langue choisie dans l'app.

## Les installer dans Firebase

Console Firebase → **Authentication → Templates** (Modèles) :

1. Cliquez sur **Validation de l'adresse e-mail**, puis sur le crayon ✏️.
2. Choisissez la **langue du modèle** (en bas : Français, puis English, puis Español).
3. Pour chaque langue :
   - **Nom de l'expéditeur** : `RCVEKTOR`
   - **Objet** : la ligne correspondante de `subjects.txt`
   - **Message** : collez tout le contenu du fichier `verify-<langue>.html`
   - **Enregistrer**
4. Recommencez avec **Réinitialisation du mot de passe** et les fichiers `reset-<langue>.html`.

Firebase remplace lui-même `%LINK%`, `%EMAIL%` et `%DISPLAY_NAME%` à l'envoi.

## Les modifier

Les textes et les couleurs sont dans `build.js`. Après une modification :

```bash
node firebase/email-templates/build.js
```

puis recollez les fichiers dans Firebase. Le logo (`logo.png`) est chargé depuis GitHub : il doit rester dans ce dossier sur la branche `main`.
