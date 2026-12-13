// The car's setup sheet: kept on the phone, and in the driver's Firestore
// document (users/{uid}, field "setupSheet") when they are signed in.
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { Prefs } from './storage';

/** Field key → value. Choices store the option key, check boxes "1". */
export type SetupValues = Record<string, string>;

const localKey = (car: string) => `setupSheet:${car}`;

export async function loadSetup(car: string): Promise<SetupValues> {
  const uid = auth?.currentUser?.uid;
  if (db && uid) {
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      const remote = snap.data()?.setupSheet?.[car];
      if (remote && typeof remote === 'object') return remote as SetupValues;
    } catch {
      // offline or rules not published: fall back to the copy on the phone
    }
  }
  const raw = await Prefs.get(localKey(car));
  return raw ? (JSON.parse(raw) as SetupValues) : {};
}

/** Saves locally, then online. Returns false if only the local copy was written. */
export async function saveSetup(car: string, values: SetupValues): Promise<boolean> {
  await Prefs.set(localKey(car), JSON.stringify(values));
  const uid = auth?.currentUser?.uid;
  if (!db || !uid) return false;
  try {
    // Field paths in a merge are replaced whole, so cleared fields disappear too.
    await setDoc(doc(db, 'users', uid), { setupSheet: { [car]: values }, updatedAt: serverTimestamp() }, { mergeFields: [`setupSheet.${car}`, 'updatedAt'] });
    return true;
  } catch {
    return false;
  }
}
