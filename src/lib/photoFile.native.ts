// Keeps a picked photo in the app's own folder (the picker only gives a temporary file).
// Only the file name is remembered: on iPhone the folder's full path changes with each update.
import { Directory, File, Paths } from 'expo-file-system';

const folder = () => new Directory(Paths.document, 'cars');

/** Copies the photo and returns the reference to remember. */
export async function keepPhoto(uri: string, car: string): Promise<string> {
  const dir = folder();
  if (!dir.exists) dir.create({ intermediates: true });
  const ext = /\.(jpe?g|png|webp|heic|heif|gif)$/i.exec(uri)?.[0].toLowerCase() ?? '.jpg';
  const name = `${car}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`;
  await new File(uri).copy(new File(dir, name));
  return name;
}

/** Reference → address to display, or null if the file is gone. */
export function photoUri(ref: string): string | null {
  const file = new File(folder(), ref);
  return file.exists ? file.uri : null;
}

export function dropPhoto(ref: string) {
  const file = new File(folder(), ref);
  if (file.exists) file.delete();
}
