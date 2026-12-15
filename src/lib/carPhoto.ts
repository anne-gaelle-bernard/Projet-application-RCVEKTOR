// The driver's own photo of the car, shared by the home, garage and full-screen views.
import { useSyncExternalStore } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { dropPhoto, keepPhoto, photoUri } from './photoFile';
import { Prefs } from './storage';

export const CAR = 'RC8B4e';
const KEY = `carPhoto:${CAR}`;

let ref: string | null = null;
let uri: string | null = null;
const listeners = new Set<() => void>();

function show(next: string | null) {
  ref = next;
  uri = next ? photoUri(next) : null;
  listeners.forEach((l) => l());
}

const loaded = Prefs.get(KEY).then((saved) => { if (saved) show(saved); }).catch(() => {});

/** Address of the driver's photo, or null to show the original one. */
export function useCarPhoto() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => uri,
    () => null,
  );
}

export type PickResult = 'saved' | 'canceled' | 'denied';

export async function pickCarPhoto(from: 'library' | 'camera'): Promise<PickResult> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
  if (from === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) return 'denied';
  }
  const picked = from === 'camera'
    ? await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync(options);
  if (picked.canceled || !picked.assets[0]) return 'canceled';

  await loaded;
  const old = ref;
  const next = await keepPhoto(picked.assets[0].uri, CAR);
  await Prefs.set(KEY, next);
  show(next);
  if (old) dropPhoto(old);
  return 'saved';
}

export async function resetCarPhoto() {
  const old = ref;
  await Prefs.remove([KEY]);
  show(null);
  if (old) dropPhoto(old);
}
