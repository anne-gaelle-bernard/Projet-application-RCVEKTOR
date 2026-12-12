// Driver profile stored in Cloud Firestore: one document per account, users/{uid}.
import { doc, getDoc, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import { Lang } from './i18n';

export type Profile = {
  name: string;
  email: string;
  lang: Lang;
  createdAt: Date | null;
};

function ref(uid: string) {
  if (!db) throw new Error('Firestore not configured');
  return doc(db, 'users', uid);
}

export async function createProfile(uid: string, p: { name: string; email: string; lang: Lang }) {
  await setDoc(ref(uid), { ...p, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
}

/** Reads the profile; creates it from the account if it does not exist yet. */
export async function loadProfile(uid: string, fallback: { name: string; email: string; lang: Lang }): Promise<Profile> {
  const snap = await getDoc(ref(uid));
  if (!snap.exists()) {
    await createProfile(uid, fallback);
    return { ...fallback, createdAt: new Date() };
  }
  const d = snap.data();
  return {
    name: d.name ?? fallback.name,
    email: d.email ?? fallback.email,
    lang: d.lang === 'EN' || d.lang === 'ES' || d.lang === 'FR' ? d.lang : fallback.lang,
    createdAt: d.createdAt instanceof Timestamp ? d.createdAt.toDate() : null,
  };
}

export async function saveProfile(uid: string, changes: Partial<Pick<Profile, 'name' | 'lang'>>) {
  await setDoc(ref(uid), { ...changes, updatedAt: serverTimestamp() }, { merge: true });
}
