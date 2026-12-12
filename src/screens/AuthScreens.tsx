import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Account, Auth, AuthError, authMessage, isEmail } from '../lib/auth';
import {
  AuthScaffold, Checkbox, FieldLabel, FooterLink, Gap, InfoText, InputField, PasswordField,
  PrimaryButton, SecondaryButton, SimpleScaffold, s,
} from '../components/ui';
import { useLang } from '../lib/i18n';
import { useToast } from '../components/Toast';
import { C } from '../theme';

// ---- Connexion --------------------------------------------------------------
export function LoginScreen(p: {
  onBack: () => void;
  onSignup: () => void;
  onForgot: (email: string) => void;
  onSuccess: (a: Account, remember: boolean) => void;
}) {
  const { t, lang } = useLang();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!isEmail(email)) return toast(t('Saisissez une adresse e-mail valide', 'Enter a valid email address', 'Introduce un correo válido'));
    if (!password) return toast(t('Saisissez votre mot de passe', 'Enter your password', 'Introduce tu contraseña'));
    setBusy(true);
    try {
      p.onSuccess(await Auth.signIn(email.trim(), password, lang), remember);
    } catch (e) {
      toast(authMessage(e, lang));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthScaffold
      onBack={p.onBack}
      title={t('Bon retour au stand', 'Welcome back to the pits', 'Bienvenido de nuevo a boxes')}
      subtitle={t('Connectez-vous pour retrouver votre garage et vos réglages.', 'Sign in to get back to your garage and setups.', 'Inicia sesión para recuperar tu garaje y tus reglajes.')}
      loginSelected
      onTabLogin={() => {}}
      onTabSignup={p.onSignup}
      footer={<FooterLink prefix={t('Pas encore de compte ? ', 'No account yet? ', '¿Aún no tienes cuenta? ')} link={t('Créer un compte', 'Create an account', 'Crear una cuenta')} onPress={p.onSignup} />}
    >
      <FieldLabel>{t('Adresse e-mail', 'Email address', 'Correo electrónico')}</FieldLabel>
      <InputField value={email} onChange={setEmail} placeholder={t('pilote@exemple.fr', 'pilot@example.com', 'piloto@ejemplo.es')} icon="mail-outline" keyboard="email-address" />
      <Gap h={14} />
      <FieldLabel>{t('Mot de passe', 'Password', 'Contraseña')}</FieldLabel>
      <PasswordField value={password} onChange={setPassword} placeholder="••••••••••" />
      <Gap h={14} />
      <View style={s.row}>
        <Pressable style={s.row} onPress={() => setRemember(!remember)} hitSlop={6}>
          <Checkbox checked={remember} />
          <Text style={{ color: C.text, fontSize: 12, marginLeft: 8 }}>{t('Se souvenir de moi', 'Remember me', 'Recordarme')}</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => p.onForgot(email.trim())} hitSlop={6}>
          <Text style={{ color: C.accent, fontSize: 12, fontWeight: '600' }}>{t('Mot de passe oublié ?', 'Forgot password?', '¿Olvidaste la contraseña?')}</Text>
        </Pressable>
      </View>
      <Gap h={20} />
      <PrimaryButton label={t('SE CONNECTER', 'SIGN IN', 'INICIAR SESIÓN')} loading={busy} onPress={submit} />
    </AuthScaffold>
  );
}

// ---- Inscription ------------------------------------------------------------
export function SignupScreen(p: { onBack: () => void; onLogin: () => void; onSuccess: (a: Account) => void }) {
  const { t, lang } = useLang();
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const msg =
      !name.trim() ? t('Choisissez un nom de pilote', 'Choose a driver name', 'Elige un nombre de piloto')
      : !isEmail(email) ? t('Saisissez une adresse e-mail valide', 'Enter a valid email address', 'Introduce un correo válido')
      : pass.length < 8 ? t('Le mot de passe doit contenir 8 caractères minimum', 'Password must be at least 8 characters', 'La contraseña debe tener al menos 8 caracteres')
      : pass !== pass2 ? t('Les mots de passe ne correspondent pas', "Passwords don't match", 'Las contraseñas no coinciden')
      : !accepted ? t('Acceptez les conditions pour continuer', 'Accept the terms to continue', 'Acepta las condiciones para continuar')
      : null;
    if (msg) return toast(msg);
    setBusy(true);
    try {
      p.onSuccess(await Auth.signUp(name.trim(), email.trim(), pass, lang));
    } catch (e) {
      toast(authMessage(e, lang));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthScaffold
      onBack={p.onBack}
      title={t('Créez votre compte pilote', 'Create your driver account', 'Crea tu cuenta de piloto')}
      subtitle={t('Enregistrez vos voitures, vos réglages et vos favoris.', 'Save your cars, setups and favourites.', 'Guarda tus coches, reglajes y favoritos.')}
      loginSelected={false}
      onTabLogin={p.onLogin}
      onTabSignup={() => {}}
      footer={<FooterLink prefix={t('Déjà inscrit ? ', 'Already registered? ', '¿Ya estás registrado? ')} link={t('Se connecter', 'Sign in', 'Iniciar sesión')} onPress={p.onLogin} />}
    >
      <FieldLabel>{t('Nom du pilote', 'Driver name', 'Nombre del piloto')}</FieldLabel>
      <InputField value={name} onChange={setName} placeholder={t('Ex. : Max_RC8', 'e.g. Max_RC8', 'Ej.: Max_RC8')} icon="person-outline" />
      <Gap h={14} />
      <FieldLabel>{t('Adresse e-mail', 'Email address', 'Correo electrónico')}</FieldLabel>
      <InputField value={email} onChange={setEmail} placeholder={t('pilote@exemple.fr', 'pilot@example.com', 'piloto@ejemplo.es')} icon="mail-outline" keyboard="email-address" />
      <Gap h={14} />
      <FieldLabel>{t('Mot de passe', 'Password', 'Contraseña')}</FieldLabel>
      <PasswordField value={pass} onChange={setPass} placeholder={t('8 caractères minimum', '8 characters minimum', 'Mínimo 8 caracteres')} />
      <Gap h={14} />
      <FieldLabel>{t('Confirmer le mot de passe', 'Confirm password', 'Confirmar contraseña')}</FieldLabel>
      <PasswordField value={pass2} onChange={setPass2} placeholder={t('Saisissez-le à nouveau', 'Enter it again', 'Introdúcela de nuevo')} />
      <Gap h={14} />
      <Pressable style={{ flexDirection: 'row' }} onPress={() => setAccepted(!accepted)}>
        <Checkbox checked={accepted} />
        <Text style={{ flex: 1, marginLeft: 8, color: C.textSecondary, fontSize: 12, lineHeight: 16 }}>
          {t("J'accepte les conditions d'utilisation et la politique de confidentialité", 'I accept the terms of use and the privacy policy', 'Acepto las condiciones de uso y la política de privacidad')}
        </Text>
      </Pressable>
      <Gap h={20} />
      <PrimaryButton label={t('CRÉER MON COMPTE', 'CREATE MY ACCOUNT', 'CREAR MI CUENTA')} loading={busy} onPress={submit} />
    </AuthScaffold>
  );
}

// ---- Mot de passe oublié ----------------------------------------------------
export function ForgotPasswordScreen(p: { initialEmail: string; onBack: () => void }) {
  const { t, lang } = useLang();
  const toast = useToast();
  const [email, setEmail] = useState(p.initialEmail);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const spam = t('Pensez à regarder dans les courriers indésirables.', 'Remember to check your spam folder.', 'Revisa también la carpeta de spam.');

  async function send() {
    if (busy) return;
    if (!isEmail(email)) return toast(t('Saisissez une adresse e-mail valide', 'Enter a valid email address', 'Introduce un correo válido'));
    setBusy(true);
    try {
      await Auth.sendPasswordReset(email.trim(), lang);
      setSentTo(email.trim());
    } catch (e) {
      // Don't reveal whether an address has an account
      if (e instanceof AuthError && e.code === 'EMAIL_NOT_FOUND') setSentTo(email.trim());
      else toast(authMessage(e, lang));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SimpleScaffold
      onBack={p.onBack}
      icon="lock-reset"
      title={t('Mot de passe oublié', 'Forgot password', 'Contraseña olvidada')}
      subtitle={sentTo ? '' : t("Saisissez l'adresse e-mail de votre compte : nous vous enverrons un lien pour choisir un nouveau mot de passe.", "Enter your account's email address: we'll send you a link to choose a new password.", 'Introduce el correo de tu cuenta: te enviaremos un enlace para elegir una nueva contraseña.')}
    >
      {sentTo == null ? (
        <>
          <FieldLabel>{t('Adresse e-mail', 'Email address', 'Correo electrónico')}</FieldLabel>
          <InputField value={email} onChange={setEmail} placeholder={t('pilote@exemple.fr', 'pilot@example.com', 'piloto@ejemplo.es')} icon="mail-outline" keyboard="email-address" />
          <Gap h={20} />
          <PrimaryButton label={t('ENVOYER LE LIEN', 'SEND THE LINK', 'ENVIAR EL ENLACE')} loading={busy} onPress={send} />
        </>
      ) : (
        <>
          <InfoText
            before={t('Si un compte existe pour ', 'If an account exists for ', 'Si existe una cuenta para ')}
            email={sentTo}
            after={t(", un e-mail vient d'être envoyé. Ouvrez le lien qu'il contient pour choisir un nouveau mot de passe, puis connectez-vous.", ', an email has just been sent. Open the link in it to choose a new password, then sign in.', ', acabamos de enviar un correo. Abre el enlace que contiene para elegir una nueva contraseña y luego inicia sesión.')}
          />
          <Gap h={8} />
          <Text style={{ color: C.textMuted, fontSize: 12 }}>{spam}</Text>
          <Gap h={20} />
          <PrimaryButton label={t('RETOUR À LA CONNEXION', 'BACK TO SIGN IN', 'VOLVER A INICIAR SESIÓN')} onPress={p.onBack} />
          <Gap h={10} />
          <SecondaryButton label={t("Renvoyer l'e-mail", 'Resend the email', 'Reenviar el correo')} onPress={send} />
        </>
      )}
    </SimpleScaffold>
  );
}

// ---- Validation de l'e-mail -------------------------------------------------
export function VerifyEmailScreen(p: {
  account: Account;
  onVerified: (a: Account) => void;
  onUpdate: (a: Account) => void;
  onOtherAccount: () => void;
}) {
  const { t, lang } = useLang();
  const toast = useToast();
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);

  async function check() {
    setChecking(true);
    try {
      const fresh = await Auth.renew(p.account, lang);
      p.onUpdate(fresh);
      if (fresh.verified) p.onVerified(fresh);
      else toast(t('E-mail pas encore validé', 'Email not confirmed yet', 'Correo aún no confirmado'));
    } catch (e) {
      toast(authMessage(e, lang));
    } finally {
      setChecking(false);
    }
  }

  async function resend() {
    if (resending) return;
    setResending(true);
    try {
      const fresh = await Auth.renew(p.account, lang);
      p.onUpdate(fresh);
      if (fresh.verified) return p.onVerified(fresh);
      await Auth.sendVerification(fresh.idToken, lang);
      toast(t('E-mail renvoyé', 'Email sent again', 'Correo reenviado'));
    } catch (e) {
      toast(authMessage(e, lang));
    } finally {
      setResending(false);
    }
  }

  return (
    <SimpleScaffold onBack={p.onOtherAccount} icon="mark-email-unread" title={t('Validez votre e-mail', 'Confirm your email', 'Confirma tu correo')}>
      <InfoText
        before={t('Nous avons envoyé un lien de validation à ', 'We sent a confirmation link to ', 'Hemos enviado un enlace de confirmación a ')}
        email={p.account.email}
        after={t('. Ouvrez-le pour activer votre compte, puis revenez ici.', '. Open it to activate your account, then come back here.', '. Ábrelo para activar tu cuenta y vuelve aquí.')}
      />
      <Gap h={8} />
      <Text style={{ color: C.textMuted, fontSize: 12 }}>{t('Pensez à regarder dans les courriers indésirables.', 'Remember to check your spam folder.', 'Revisa también la carpeta de spam.')}</Text>
      <Gap h={20} />
      <PrimaryButton label={t("J'AI VALIDÉ MON E-MAIL", "I'VE CONFIRMED MY EMAIL", 'YA HE CONFIRMADO MI CORREO')} loading={checking} onPress={check} />
      <Gap h={10} />
      <SecondaryButton label={t("Renvoyer l'e-mail", 'Resend the email', 'Reenviar el correo')} onPress={resend} />
      <Gap h={18} />
      <Pressable onPress={p.onOtherAccount} style={{ alignItems: 'center' }} hitSlop={8}>
        <Text style={{ color: C.accent, fontSize: 13, fontWeight: '600' }}>{t('Utiliser un autre compte', 'Use another account', 'Usar otra cuenta')}</Text>
      </Pressable>
    </SimpleScaffold>
  );
}
