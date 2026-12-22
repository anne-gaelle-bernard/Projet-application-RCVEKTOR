// Race calendar stored in Cloud Firestore: one document per race in the "races" collection.
//   name  (string)     race name, e.g. "Grand Prix de Lyon"
//   date  (timestamp)  day and start time of the race
//   heat  (string)     optional, heat or series, e.g. "3"
import { collection, getDocs, limit, orderBy, query, Timestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import { Lang } from './i18n';

//   place  (string)    optional, track or town, e.g. "Saint-Priest"
//   podium (array)     optional, once the race is over: driver names, winner first
export type Race = { id: string; name: string; date: Date; heat: string | null; place: string | null; podium: string[] };

const text = (v: unknown) => (v != null && v !== '' ? String(v) : null);

function toRace(id: string, x: Record<string, unknown>): Race | null {
  if (!(x.date instanceof Timestamp)) return null;
  return {
    id,
    name: typeof x.name === 'string' ? x.name : '',
    date: x.date.toDate(),
    heat: text(x.heat),
    place: text(x.place),
    podium: Array.isArray(x.podium) ? x.podium.map(String).filter(Boolean) : [],
  };
}

/** The next race still to come (today included), or null when none is planned. */
export async function loadNextRace(): Promise<Race | null> {
  if (!db) return null;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const snap = await getDocs(
    query(collection(db, 'races'), where('date', '>=', Timestamp.fromDate(startOfToday)), orderBy('date'), limit(1)),
  );
  const d = snap.docs[0];
  return d ? toRace(d.id, d.data()) : null;
}

/** The whole race calendar, oldest first (a club calendar stays small). */
export async function loadRaces(): Promise<Race[]> {
  if (!db) return [];
  const snap = await getDocs(query(collection(db, 'races'), orderBy('date'), limit(500)));
  return snap.docs.flatMap((d) => toRace(d.id, d.data()) ?? []);
}

export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Whole days from today to the race day (0 = today). */
export function daysUntil(date: Date) {
  const a = new Date();
  a.setHours(0, 0, 0, 0);
  const b = new Date(date);
  b.setHours(0, 0, 0, 0);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export const MONTH_NAMES: Record<Lang, string[]> = {
  FR: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'],
  EN: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ES: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
};

/** Monday first. */
export const DAY_LETTERS: Record<Lang, string[]> = {
  FR: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
  EN: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  ES: ['L', 'M', 'X', 'J', 'V', 'S', 'D'],
};

const MONTHS: Record<Lang, string[]> = {
  FR: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  EN: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ES: ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sept.', 'oct.', 'nov.', 'dic.'],
};

/** "06 déc. · Série 3 · 09:30" / "Dec 06 · Heat 3 · 09:30" / "06 dic. · Serie 3 · 09:30" */
export function raceLine(race: Race, lang: Lang) {
  const dd = String(race.date.getDate()).padStart(2, '0');
  const mon = MONTHS[lang][race.date.getMonth()];
  const day = lang === 'EN' ? `${mon} ${dd}` : `${dd} ${mon}`;
  const time = `${String(race.date.getHours()).padStart(2, '0')}:${String(race.date.getMinutes()).padStart(2, '0')}`;
  const heat = race.heat ? `${lang === 'EN' ? 'Heat' : lang === 'ES' ? 'Serie' : 'Série'} ${race.heat}` : null;
  return [day, heat, time].filter(Boolean).join(' · ');
}
