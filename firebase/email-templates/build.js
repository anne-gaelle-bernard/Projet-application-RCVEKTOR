// Generates the Firebase Authentication e-mail templates in the RCVEKTOR style.
// Usage: node firebase/email-templates/build.js
// Then paste each *.html file into Firebase console → Authentication → Templates (see README.md here).
// Firebase replaces %LINK%, %EMAIL%, %DISPLAY_NAME% and %APP_NAME% when it sends the e-mail.
const fs = require('fs');
const path = require('path');

const LOGO = 'https://raw.githubusercontent.com/anne-gaelle-bernard/Projet-application-RCVEKTOR/main/firebase/email-templates/logo.png';
const C = {
  bg: '#0A0A0B', surface: '#151516', line: '#2C2C2E', accent: '#E30613', accentBright: '#FF2B2B',
  accentDeep: '#B0000A', silver: '#D9D9DC', text: '#F5F5F5', textSecondary: '#A6A6AA', textMuted: '#6B6B70',
};
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const texts = {
  verify: {
    fr: {
      subject: 'Validez votre adresse e-mail RCVEKTOR',
      overline: 'BIENVENUE DANS LE PADDOCK',
      title: 'Validez votre e-mail',
      hello: 'Bonjour %DISPLAY_NAME%,',
      body: 'Merci d’avoir créé votre compte pilote RCVEKTOR. Confirmez votre adresse <strong style="color:' + C.text + ';">%EMAIL%</strong> pour activer votre compte et retrouver votre garage et vos réglages.',
      button: 'VALIDER MON E-MAIL',
      after: 'Revenez ensuite dans l’application et touchez « J’ai validé mon e-mail ».',
      fallback: 'Le bouton ne fonctionne pas ? Copiez ce lien dans votre navigateur :',
      ignore: 'Vous n’avez pas créé de compte RCVEKTOR ? Ignorez simplement cet e-mail.',
    },
    en: {
      subject: 'Confirm your RCVEKTOR email address',
      overline: 'WELCOME TO THE PADDOCK',
      title: 'Confirm your email',
      hello: 'Hello %DISPLAY_NAME%,',
      body: 'Thanks for creating your RCVEKTOR driver account. Confirm your address <strong style="color:' + C.text + ';">%EMAIL%</strong> to activate your account and get to your garage and setups.',
      button: 'CONFIRM MY EMAIL',
      after: 'Then go back to the app and tap “I’ve confirmed my email”.',
      fallback: 'Button not working? Copy this link into your browser:',
      ignore: 'Didn’t create a RCVEKTOR account? Just ignore this email.',
    },
    es: {
      subject: 'Confirma tu correo de RCVEKTOR',
      overline: 'BIENVENIDO AL PADDOCK',
      title: 'Confirma tu correo',
      hello: 'Hola %DISPLAY_NAME%:',
      body: 'Gracias por crear tu cuenta de piloto RCVEKTOR. Confirma tu dirección <strong style="color:' + C.text + ';">%EMAIL%</strong> para activar tu cuenta y acceder a tu garaje y tus reglajes.',
      button: 'CONFIRMAR MI CORREO',
      after: 'Después vuelve a la aplicación y toca «Ya he confirmado mi correo».',
      fallback: '¿El botón no funciona? Copia este enlace en tu navegador:',
      ignore: '¿No has creado una cuenta RCVEKTOR? Ignora este correo.',
    },
  },
  reset: {
    fr: {
      subject: 'Réinitialisez votre mot de passe RCVEKTOR',
      overline: 'RETOUR AU STAND',
      title: 'Nouveau mot de passe',
      hello: 'Bonjour,',
      body: 'Vous avez demandé à changer le mot de passe du compte RCVEKTOR <strong style="color:' + C.text + ';">%EMAIL%</strong>. Touchez le bouton pour en choisir un nouveau.',
      button: 'CHOISIR UN MOT DE PASSE',
      after: 'Ensuite, connectez-vous dans l’application avec votre nouveau mot de passe.',
      fallback: 'Le bouton ne fonctionne pas ? Copiez ce lien dans votre navigateur :',
      ignore: 'Vous n’avez rien demandé ? Ignorez cet e-mail : votre mot de passe actuel reste valable.',
    },
    en: {
      subject: 'Reset your RCVEKTOR password',
      overline: 'BACK TO THE PITS',
      title: 'New password',
      hello: 'Hello,',
      body: 'You asked to change the password of the RCVEKTOR account <strong style="color:' + C.text + ';">%EMAIL%</strong>. Tap the button to choose a new one.',
      button: 'CHOOSE A PASSWORD',
      after: 'Then sign in to the app with your new password.',
      fallback: 'Button not working? Copy this link into your browser:',
      ignore: 'Didn’t ask for this? Ignore this email: your current password still works.',
    },
    es: {
      subject: 'Restablece tu contraseña de RCVEKTOR',
      overline: 'VUELTA A BOXES',
      title: 'Nueva contraseña',
      hello: 'Hola:',
      body: 'Has pedido cambiar la contraseña de la cuenta RCVEKTOR <strong style="color:' + C.text + ';">%EMAIL%</strong>. Toca el botón para elegir una nueva.',
      button: 'ELEGIR UNA CONTRASEÑA',
      after: 'Después inicia sesión en la aplicación con tu nueva contraseña.',
      fallback: '¿El botón no funciona? Copia este enlace en tu navegador:',
      ignore: '¿No lo has pedido? Ignora este correo: tu contraseña actual sigue siendo válida.',
    },
  },
};

const footer = {
  fr: 'RCVEKTOR · La technologie au service de votre passion RC',
  en: 'RCVEKTOR · Technology serving your RC passion',
  es: 'RCVEKTOR · La tecnología al servicio de tu pasión RC',
};

/** E-mail body: tables and inline styles only, so it renders in Gmail, Outlook and Apple Mail. */
function render(t, lang) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${C.bg};margin:0;padding:0;">
  <tr>
    <td align="center" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
        <tr>
          <td align="center" style="padding-bottom:20px;">
            <img src="${LOGO}" width="88" height="88" alt="RC VEKTOR" style="display:block;border:0;width:88px;height:88px;">
            <div style="font-family:${FONT};font-size:18px;font-weight:800;letter-spacing:1px;color:${C.silver};padding-top:10px;">RCVEKTOR</div>
          </td>
        </tr>
        <tr>
          <td style="background-color:${C.surface};border:1px solid ${C.line};border-radius:16px;padding:32px 28px;">
            <div style="font-family:${FONT};font-size:11px;font-weight:700;letter-spacing:1.2px;color:${C.accent};">${t.overline}</div>
            <div style="font-family:${FONT};font-size:26px;font-weight:800;line-height:32px;color:${C.text};padding-top:8px;">${t.title}</div>
            <div style="height:3px;width:48px;background-color:${C.accent};border-radius:2px;margin:16px 0 20px 0;line-height:3px;font-size:0;">&nbsp;</div>
            <div style="font-family:${FONT};font-size:15px;line-height:23px;color:${C.textSecondary};">${t.hello}</div>
            <div style="font-family:${FONT};font-size:15px;line-height:23px;color:${C.textSecondary};padding-top:8px;">${t.body}</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 20px 0;">
              <tr>
                <td align="center" bgcolor="${C.accent}" style="border-radius:12px;background-color:${C.accent};background-image:linear-gradient(180deg,${C.accentBright},${C.accent},${C.accentDeep});border:1px solid ${C.accentBright};">
                  <a href="%LINK%" target="_blank" style="display:block;padding:16px 20px;font-family:${FONT};font-size:15px;font-weight:800;letter-spacing:0.6px;color:#FFFFFF;text-decoration:none;border-radius:12px;">${t.button}</a>
                </td>
              </tr>
            </table>
            <div style="font-family:${FONT};font-size:14px;line-height:21px;color:${C.textSecondary};">${t.after}</div>
            <div style="border-top:1px solid ${C.line};margin-top:24px;padding-top:16px;font-family:${FONT};font-size:12px;line-height:18px;color:${C.textMuted};">
              ${t.fallback}<br>
              <a href="%LINK%" target="_blank" style="color:${C.accentBright};word-break:break-all;">%LINK%</a>
            </div>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:20px 12px 0 12px;font-family:${FONT};font-size:12px;line-height:18px;color:${C.textMuted};">
            ${t.ignore}<br><br>
            <span style="color:${C.textSecondary};">${footer[lang]}</span>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
`;
}

const dir = __dirname;
const subjects = [];
for (const kind of Object.keys(texts)) {
  for (const lang of Object.keys(texts[kind])) {
    const t = texts[kind][lang];
    fs.writeFileSync(path.join(dir, `${kind}-${lang}.html`), render(t, lang));
    subjects.push(`${kind}-${lang}: ${t.subject}`);
  }
}
fs.writeFileSync(path.join(dir, 'subjects.txt'), subjects.join('\n') + '\n');
console.log(subjects.join('\n'));
