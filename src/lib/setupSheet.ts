// The car's setup sheets: several named sheets per car, kept on the phone and in the
// driver's Firestore document (users/{uid}, field "setupSheets.{car}") when signed in.
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { Prefs } from './storage';

/** Field key → value. Choices store the option key, check boxes "1". */
export type SetupValues = Record<string, string>;

/** One named sheet. `updatedAt` is in milliseconds. */
export type Sheet = { id: string; name: string; values: SetupValues; updatedAt: number };

const listKey = (car: string) => `setupSheets:${car}`;
/** Before named sheets, each car had a single sheet stored here. */
const oldKey = (car: string) => `setupSheet:${car}`;

export const newSheetId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const isValues = (x: unknown): x is SetupValues => !!x && typeof x === 'object' && !Array.isArray(x);

function clean(raw: unknown): Sheet[] | null {
  if (!Array.isArray(raw)) return null;
  return raw
    .filter((s): s is Sheet => !!s && typeof s.id === 'string' && isValues(s.values))
    .map((s) => ({ id: s.id, name: typeof s.name === 'string' ? s.name : '', values: s.values, updatedAt: Number(s.updatedAt) || 0 }));
}

/** The single sheet from before becomes the first named sheet. */
const migrate = (values: unknown): Sheet[] | null =>
  isValues(values) && Object.keys(values).length > 0
    ? [{ id: newSheetId(), name: 'Fiche 1', values, updatedAt: Date.now() }]
    : null;

const newestFirst = (list: Sheet[]) => [...list].sort((a, b) => b.updatedAt - a.updatedAt);

export async function loadSheets(car: string): Promise<Sheet[]> {
  const uid = auth?.currentUser?.uid;
  if (db && uid) {
    try {
      const data = (await getDoc(doc(db, 'users', uid))).data();
      const remote = clean(data?.setupSheets?.[car]) ?? migrate(data?.setupSheet?.[car]);
      if (remote) return newestFirst(remote);
    } catch {
      // offline or rules not published: fall back to the copy on the phone
    }
  }
  const raw = await Prefs.get(listKey(car));
  if (raw) return newestFirst(clean(JSON.parse(raw)) ?? []);
  const old = await Prefs.get(oldKey(car));
  return (old && migrate(JSON.parse(old))) || [];
}

/** Saves the whole list locally, then online. Returns false if only the local copy was written. */
export async function saveSheets(car: string, sheets: Sheet[]): Promise<boolean> {
  await Prefs.set(listKey(car), JSON.stringify(sheets));
  const uid = auth?.currentUser?.uid;
  if (!db || !uid) return false;
  try {
    // A field path in a merge is replaced whole, so deleted sheets disappear too.
    await setDoc(doc(db, 'users', uid), { setupSheets: { [car]: sheets }, updatedAt: serverTimestamp() }, { mergeFields: [`setupSheets.${car}`, 'updatedAt'] });
    return true;
  } catch {
    return false;
  }
}
