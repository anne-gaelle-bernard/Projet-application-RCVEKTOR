import { Prefs } from './storage';
import { Lang, pick } from './i18n';

/**
 * Firebase project Web API key (Firebase console → Project settings → General).
 * It identifies the project and is not a secret: every Firebase app ships it.
 * Can also come from the EXPO_PUBLIC_FIREBASE_API_KEY environment variable.
 */
export const FIREBASE_API_KEY: string = process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '';

/** Signed-in account. `refreshToken` keeps the user signed in between launches. */
export type Account = {
  email: string;
  name: string;
  verified: boolean;
  idToken: string;
  refreshToken: string;
};

/** A Firebase error code such as EMAIL_EXISTS, or NETWORK / NOT_CONFIGURED. */
export class AuthError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

const IDENTITY = 'https://identitytoolkit.googleapis.com/v1/accounts:';
const SECURE_TOKEN = 'https://securetoken.googleapis.com/v1/token';

async function parse(res: Response) {
  let body: any;
  try {
    body = await res.json();
  } catch {
    throw new AuthError('NETWORK');
  }
  if (!res.ok) {
    // e.g. "WEAK_PASSWORD : Password should be at least 6 characters"
    const msg: string = body?.error?.message ?? 'UNKNOWN';
    throw new AuthError(msg.split(' ')[0].split(':')[0]);
  }
  return body;
}

async function call(method: string, lang: Lang, body: object) {
  if (!FIREBASE_API_KEY) throw new AuthError('NOT_CONFIGURED');
  let res: Response;
  try {
    res = await fetch(`${IDENTITY}${method}?key=${FIREBASE_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Firebase-Locale': lang.toLowerCase(), // language of the e-mails
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthError('NETWORK');
  }
  return parse(res);
}

export const Auth = {
  /** Creates the account, saves the driver name and sends the confirmation e-mail. */
  async signUp(name: string, email: string, password: string, lang: Lang): Promise<Account> {
    const r = await call('signUp', lang, { email, password, returnSecureToken: true });
    await call('update', lang, { idToken: r.idToken, displayName: name, returnSecureToken: false });
    await Auth.sendVerification(r.idToken, lang);
    return { email: r.email, name, verified: false, idToken: r.idToken, refreshToken: r.refreshToken };
  },

  async signIn(email: string, password: string, lang: Lang): Promise<Account> {
    const r = await call('signInWithPassword', lang, { email, password, returnSecureToken: true });
    return Auth.refreshInfo(
      { email: r.email, name: r.displayName ?? '', verified: false, idToken: r.idToken, refreshToken: r.refreshToken },
      lang,
    );
  },

  sendVerification(idToken: string, lang: Lang) {
    return call('sendOobCode', lang, { requestType: 'VERIFY_EMAIL', idToken });
  },

  sendPasswordReset(email: string, lang: Lang) {
    return call('sendOobCode', lang, { requestType: 'PASSWORD_RESET', email });
  },

  /** Reads the account from the server (is the e-mail confirmed yet?). */
  async refreshInfo(account: Account, lang: Lang): Promise<Account> {
    const r = await call('lookup', lang, { idToken: account.idToken });
    const u = r.users[0];
    return { ...account, email: u.email, name: u.displayName || account.name, verified: !!u.emailVerified };
  },

  /** Gets a fresh ID token from the saved refresh token (ID tokens expire after one hour). */
  async renew(account: Account, lang: Lang): Promise<Account> {
    if (!FIREBASE_API_KEY) throw new AuthError('NOT_CONFIGURED');
    let res: Response;
    try {
      res = await fetch(`${SECURE_TOKEN}?key=${FIREBASE_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(account.refreshToken)}`,
      });
    } catch {
      throw new AuthError('NETWORK');
    }
    const r = await parse(res);
    return Auth.refreshInfo({ ...account, idToken: r.id_token, refreshToken: r.refresh_token }, lang);
  },

  // ---- Saved session ("Se souvenir de moi") ----
  async save(a: Account) {
    await Prefs.set('auth_email', a.email);
    await Prefs.set('auth_name', a.name);
    await Prefs.set('auth_verified', a.verified ? '1' : '0');
    await Prefs.set('auth_refresh', a.refreshToken);
  },

  async load(): Promise<Account | null> {
    const refresh = await Prefs.get('auth_refresh');
    if (!refresh) return null;
    return {
      email: (await Prefs.get('auth_email')) ?? '',
      name: (await Prefs.get('auth_name')) ?? '',
      verified: (await Prefs.get('auth_verified')) === '1',
      idToken: '',
      refreshToken: refresh,
    };
  },

  clear() {
    return Prefs.remove(['auth_email', 'auth_name', 'auth_verified', 'auth_refresh']);
  },
};

export function isEmail(s: string) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.trim());
}

/** User-facing message for an error thrown by Auth. */
export function authMessage(e: unknown, lang: Lang): string {
  const code = e instanceof AuthError ? e.code : 'UNKNOWN';
  const t = (fr: string, en: string, es: string) => pick(lang, fr, en, es);
  switch (code) {
    case 'EMAIL_EXISTS':
      return t('Un compte existe déjà avec cette adresse e-mail', 'An account already exists with this email', 'Ya existe una cuenta con este correo');
    case 'EMAIL_NOT_FOUND':
    case 'INVALID_PASSWORD':
    case 'INVALID_LOGIN_CREDENTIALS':
      return t('E-mail ou mot de passe incorrect', 'Incorrect email or password', 'Correo o contraseña incorrectos');
    case 'INVALID_EMAIL':
      return t('Adresse e-mail invalide', 'Invalid email address', 'Correo no válido');
    case 'WEAK_PASSWORD':
      return t('Mot de passe trop faible', 'Password too weak', 'Contraseña demasiado débil');
    case 'USER_DISABLED':
      return t('Ce compte a été désactivé', 'This account has been disabled', 'Esta cuenta ha sido desactivada');
    case 'TOO_MANY_ATTEMPTS_TRY_LATER':
      return t('Trop de tentatives, réessayez plus tard', 'Too many attempts, try again later', 'Demasiados intentos, inténtalo más tarde');
    case 'TOKEN_EXPIRED':
    case 'INVALID_ID_TOKEN':
    case 'USER_NOT_FOUND':
    case 'INVALID_REFRESH_TOKEN':
      return t('Session expirée, reconnectez-vous', 'Session expired, please sign in again', 'Sesión caducada, vuelve a iniciar sesión');
    case 'NETWORK':
      return t('Pas de connexion internet', 'No internet connection', 'Sin conexión a internet');
    case 'NOT_CONFIGURED':
      return t('Comptes pas encore configurés (clé Firebase manquante)', 'Accounts not set up yet (missing Firebase key)', 'Cuentas aún no configuradas (falta la clave de Firebase)');
    default:
      return t(`Une erreur est survenue (${code})`, `Something went wrong (${code})`, `Se ha producido un error (${code})`);
  }
}
