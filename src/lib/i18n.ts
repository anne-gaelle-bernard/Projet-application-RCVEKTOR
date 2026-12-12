import { createContext, useContext } from 'react';
import { getLocales } from 'expo-localization';
import { Prefs } from './storage';

/** App languages, in the order shown in the switcher. */
export type Lang = 'FR' | 'EN' | 'ES';
export const LANGS: Lang[] = ['FR', 'EN', 'ES'];

/** Picks the text for a language: pick(lang, "Bonjour", "Hello", "Hola"). */
export function pick(lang: Lang, fr: string, en: string, es: string) {
  return lang === 'EN' ? en : lang === 'ES' ? es : fr;
}

type LangContextValue = { lang: Lang; setLang: (l: Lang) => void };
export const LangContext = createContext<LangContextValue>({ lang: 'FR', setLang: () => {} });

/** Current language plus a `t(fr, en, es)` helper. */
export function useLang() {
  const { lang, setLang } = useContext(LangContext);
  const t = (fr: string, en: string, es: string) => pick(lang, fr, en, es);
  return { lang, setLang, t };
}

const KEY = 'lang';

/** Saved choice, else the phone's language when it is one we support, else French. */
export async function loadLang(): Promise<Lang> {
  const saved = await Prefs.get(KEY);
  if (saved === 'FR' || saved === 'EN' || saved === 'ES') return saved;
  const sys = getLocales()[0]?.languageCode;
  return sys === 'en' ? 'EN' : sys === 'es' ? 'ES' : 'FR';
}

export function saveLang(lang: Lang) {
  return Prefs.set(KEY, lang);
}
