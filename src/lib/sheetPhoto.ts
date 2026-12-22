// Photos of the driver's paper setup sheets, kept on the phone (or in the browser on the web).
import { useSyncExternalStore } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { dropPhoto, keepPhoto, photoUri } from './photoFile';
import { Prefs } from './storage';
import { CAR, PickResult } from './carPhoto';

const KEY = `sheetPhotos:${CAR}`;

type Saved = { ref: string; at: number };
export type SheetPhoto = { ref: string; uri: string; at: number };

let saved: Saved[] = [];
let shown: SheetPhoto[] = [];
const listeners = new Set<() => void>();

function show(next: Saved[]) {
  saved = next;
  shown = next.flatMap((s) => {
    const uri = photoUri(s.ref);
    return uri ? [{ ...s, uri }] : [];
  });
  listeners.forEach((l) => l());
}

const loaded = Prefs.get(KEY)
  .then((raw) => { if (raw) show(JSON.parse(raw)); })
  .catch(() => {});

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** The setup sheet photos, newest first. */
export function useSheetPhotos() {
  return useSyncExternalStore(subscribe, () => shown, () => shown);
}

/** Adds a photo of a setup sheet from the camera, or one or more from the library. */
export async function addSheetPhotos(from: 'library' | 'camera'): Promise<PickResult> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.85 };
  if (from === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) return 'denied';
  }
  const picked = from === 'camera'
    ? await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync({ ...options, allowsMultipleSelection: true, selectionLimit: 10 });
  if (picked.canceled || !picked.assets.length) return 'canceled';

  await loaded;
  const now = Date.now();
  const added: Saved[] = [];
  for (const a of picked.assets) added.push({ ref: await keepPhoto(a.uri, `${CAR}-sheet`), at: now });
  const next = [...added, ...saved];
  try {
    await Prefs.set(KEY, JSON.stringify(next));
  } catch (e) {
    added.forEach((s) => dropPhoto(s.ref));
    throw e;
  }
  show(next);
  return 'saved';
}

/** Deletes one setup sheet photo. */
export async function removeSheetPhoto(ref: string) {
  await loaded;
  const next = saved.filter((s) => s.ref !== ref);
  await Prefs.set(KEY, JSON.stringify(next));
  show(next);
  dropPhoto(ref);
}
