// Accounts with Firebase Authentication: sign up, sign in, e-mail confirmation, password reset.
import {
  createUserWithEmailAndPassword, reload, sendEmailVerification, sendPasswordResetEmail,
  signInWithEmailAndPassword, signOut, updateProfile, User,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth } from './firebase';
import { Lang, pick } from './i18n';
import { createProfile } from './profile';
import { Prefs } from './storage';

/** Thrown when the Firebase project settings are still empty (src/lib/firebaseConfig.ts). */
export class NotConfiguredError extends Error {}

function needAuth() {
  if (!auth) throw new NotConfiguredError();
  return auth;
}

/** E-mails (confirmation, password reset) are sent in the app's language. */
function useLanguage(lang: Lang) {
  needAuth().languageCode = lang.toLowerCase();
}

export const Auth = {
  /** Creates the account, saves the driver profile in Firestore and sends the confirmation e-mail. */
  async signUp(name: string, email: string, password: string, lang: Lang): Promise<User> {
    const a = needAuth();
    useLanguage(lang);
    const { user } = await createUserWithEmailAndPassword(a, email, password);
    await updateProfile(user, { displayName: name });
    // The account exists from here on: if the profile can't be written now (offline, database
    // rules), it is created at the next sign-in by loadProfile, so don't fail the sign-up.
    await createProfile(user.uid, { name, email: user.email ?? email, lang }).catch(() => {});
    await sendEmailVerification(user);
    await Prefs.set('remember', '1');
    return user;
  },

  async signIn(email: string, password: string, remember: boolean): Promise<User> {
    const { user } = await signInWithEmailAndPassword(needAuth(), email, password);
    await Prefs.set('remember', remember ? '1' : '0');
    return user;
  },

  async sendPasswordReset(email: string, lang: Lang) {
    useLanguage(lang);
    await sendPasswordResetEmail(needAuth(), email);
  },

  async resendVerification(lang: Lang) {
    const user = needAuth().currentUser;
    if (!user) throw new FirebaseError('auth/no-current-user', '');
    useLanguage(lang);
    await sendEmailVerification(user);
  },

  /** Asks the server whether the e-mail has been confirmed since. */
  async isVerified(): Promise<boolean> {
    const user = needAuth().currentUser;
    if (!user) return false;
    await reload(user);
    return user.emailVerified;
  },

  signOut() {
    return auth ? signOut(auth) : Promise.resolve();
  },
};

export function isEmail(s: string) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.trim());
}

/** User-facing message for an error thrown by Firebase. */
export function authMessage(e: unknown, lang: Lang): string {
  const t = (fr: string, en: string, es: string) => pick(lang, fr, en, es);
  if (e instanceof NotConfiguredError) {
    return t('Firebase pas encore configuré (src/lib/firebaseConfig.ts)', 'Firebase not set up yet (src/lib/firebaseConfig.ts)', 'Firebase aún no configurado (src/lib/firebaseConfig.ts)');
  }
  const code = e instanceof FirebaseError ? e.code : 'unknown';
  switch (code) {
    case 'auth/email-already-in-use':
      return t('Un compte existe déjà avec cette adresse e-mail', 'An account already exists with this email', 'Ya existe una cuenta con este correo');
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return t('E-mail ou mot de passe incorrect', 'Incorrect email or password', 'Correo o contraseña incorrectos');
    case 'auth/invalid-email':
      return t('Adresse e-mail invalide', 'Invalid email address', 'Correo no válido');
    case 'auth/weak-password':
      return t('Mot de passe trop faible', 'Password too weak', 'Contraseña demasiado débil');
    case 'auth/user-disabled':
      return t('Ce compte a été désactivé', 'This account has been disabled', 'Esta cuenta ha sido desactivada');
    case 'auth/too-many-requests':
      return t('Trop de tentatives, réessayez plus tard', 'Too many attempts, try again later', 'Demasiados intentos, inténtalo más tarde');
    case 'auth/network-request-failed':
    case 'unavailable':
      return t('Pas de connexion internet', 'No internet connection', 'Sin conexión a internet');
    case 'auth/requires-recent-login':
    case 'auth/user-token-expired':
    case 'auth/no-current-user':
      return t('Session expirée, reconnectez-vous', 'Session expired, please sign in again', 'Sesión caducada, vuelve a iniciar sesión');
    case 'permission-denied':
      return t('Accès refusé à la base de données', 'Database access denied', 'Acceso denegado a la base de datos');
    default:
      return t(`Une erreur est survenue (${code})`, `Something went wrong (${code})`, `Se ha producido un error (${code})`);
  }
}
