// Race calendar stored in Cloud Firestore: one document per race in the "races" collection.
//   name  (string)     race name, e.g. "Grand Prix de Lyon"
//   date  (timestamp)  day and start time of the race
//   heat  (string)     optional, heat or series, e.g. "3"
import { collection, getDocs, limit, orderBy, query, Timestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import { Lang } from './i18n';

export type Race = { id: string; name: string; date: Date; heat: string | null };

/** The next race still to come (today included), or null when none is planned. */
export async function loadNextRace(): Promise<Race | null> {
  if (!db) return null;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const snap = await getDocs(
    query(collection(db, 'races'), where('date', '>=', Timestamp.fromDate(startOfToday)), orderBy('date'), limit(1)),
  );
  const d = snap.docs[0];
  if (!d) return null;
  const x = d.data();
  return {
    id: d.id,
    name: typeof x.name === 'string' ? x.name : '',
    date: (x.date as Timestamp).toDate(),
    heat: x.heat != null && x.heat !== '' ? String(x.heat) : null,
  };
}

/** Whole days from today to the race day (0 = today). */
export function daysUntil(date: Date) {
  const a = new Date();
  a.setHours(0, 0, 0, 0);
  const b = new Date(date);
  b.setHours(0, 0, 0, 0);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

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
