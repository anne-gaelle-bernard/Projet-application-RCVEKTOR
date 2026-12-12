import AsyncStorage from '@react-native-async-storage/async-storage';

/** Small key/value store saved on the phone (or in the browser on the web). */
export const Prefs = {
  get: (key: string) => AsyncStorage.getItem(key),
  set: (key: string, value: string) => AsyncStorage.setItem(key, value),
  remove: (keys: string[]) => AsyncStorage.multiRemove(keys),
};
