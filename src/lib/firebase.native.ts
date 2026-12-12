// Firebase on iPhone and Android: the session is kept in AsyncStorage between launches.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { firebaseConfig, isFirebaseConfigured } from './firebaseConfig';

let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  const first = getApps().length === 0;
  const app = first ? initializeApp(firebaseConfig) : getApp();
  auth = first ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }) : getAuth(app);
  db = getFirestore(app);
}

export { auth, db };
