// The driver's own photos of the car, shared by the home, garage and full-screen views.
import { useSyncExternalStore } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { dropPhoto, keepPhoto, photoUri } from './photoFile';
import { Prefs } from './storage';

export const CAR = 'RC8B4e';
const KEY = `carPhotos:${CAR}`;
const OLD_KEY = `carPhoto:${CAR}`; // before: a single photo

let refs: string[] = [];
let uris: string[] = [];
const listeners = new Set<() => void>();

function show(next: string[]) {
  refs = next;
  uris = next.map(photoUri).filter((u): u is string => !!u);
  listeners.forEach((l) => l());
}

const loaded = (async () => {
  const saved = await Prefs.get(KEY);
  if (saved) return show(JSON.parse(saved));
  const old = await Prefs.get(OLD_KEY);
  if (old) {
    await Prefs.set(KEY, JSON.stringify([old]));
    await Prefs.remove([OLD_KEY]);
    show([old]);
  }
})().catch(() => {});

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Addresses of the driver's photos, newest first; empty to show the original one. */
export function useCarPhotos() {
  return useSyncExternalStore(subscribe, () => uris, () => uris);
}

/** The newest photo of the driver, or null for the original one. */
export function useCarPhoto() {
  return useCarPhotos()[0] ?? null;
}

export type PickResult = 'saved' | 'canceled' | 'denied';

/** Adds one photo from the camera, or one or more from the library, in front of the others. */
export async function addCarPhotos(from: 'library' | 'camera'): Promise<PickResult> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
  if (from === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) return 'denied';
  }
  const picked = from === 'camera'
    ? await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync({ ...options, allowsMultipleSelection: true, selectionLimit: 10 });
  if (picked.canceled || !picked.assets.length) return 'canceled';

  await loaded;
  const added: string[] = [];
  for (const a of picked.assets) added.push(await keepPhoto(a.uri, CAR));
  const next = [...added, ...refs];
  try {
    await Prefs.set(KEY, JSON.stringify(next));
  } catch (e) {
    added.forEach(dropPhoto);
    throw e;
  }
  show(next);
  return 'saved';
}

/** Removes the photo shown at this place in the list. */
export async function removeCarPhoto(index: number) {
  await loaded;
  const live = refs.filter((r) => photoUri(r));
  const gone = live[index];
  if (!gone) return;
  const next = refs.filter((r) => r !== gone);
  await Prefs.set(KEY, JSON.stringify(next));
  show(next);
  dropPhoto(gone);
}
