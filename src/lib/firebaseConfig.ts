/**
 * Firebase project settings: Firebase console → Project settings → General → "Your apps" → Web app → Config.
 * These values identify the project; they are not secrets (every Firebase app ships them).
 * Data access is protected by the Firestore security rules in firestore.rules.
 */
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

export const isFirebaseConfigured = firebaseConfig.apiKey !== '' && firebaseConfig.projectId !== '';
