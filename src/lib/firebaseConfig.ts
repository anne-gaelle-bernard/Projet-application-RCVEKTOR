/**
 * Firebase project settings: Firebase console → Project settings → General → "Your apps" → Web app → Config.
 * These values identify the project; they are not secrets (every Firebase app ships them).
 * Data access is protected by the Firestore security rules in firestore.rules.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyDAhXCQlflI8Ytt7b7d1hzyO_09nwh5N_M',
  authDomain: 'rcvektor-b7316.firebaseapp.com',
  projectId: 'rcvektor-b7316',
  storageBucket: 'rcvektor-b7316.firebasestorage.app',
  messagingSenderId: '23252905690',
  appId: '1:23252905690:web:0b7f8d7b1fb4c0bc897fe3',
};

export const isFirebaseConfigured = firebaseConfig.apiKey !== '' && firebaseConfig.projectId !== '';
