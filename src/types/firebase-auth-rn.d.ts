// firebase/auth's published types are the web ones; on iPhone/Android Metro loads the React Native
// build, which also exports getReactNativePersistence. Declare it so TypeScript knows about it.
import type { Persistence } from 'firebase/auth';

declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
  }): Persistence;
}
