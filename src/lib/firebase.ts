import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  ReCaptchaV3Provider,
  type AppCheck,
} from 'firebase/app-check';
import { getAuth, signInAnonymously, type Auth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';
import { getFirestore, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://ranking-7682a-default-rtdb.firebaseio.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const recaptchaSiteKey = import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId,
);

let appCheck: AppCheck | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let realtimeDb: Database | null = null;

if (isFirebaseConfigured) {
  const app: FirebaseApp = initializeApp(firebaseConfig);

  if (recaptchaSiteKey && typeof window !== 'undefined') {
    if (
      import.meta.env.DEV &&
      import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN
    ) {
      (
        self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean }
      ).FIREBASE_APPCHECK_DEBUG_TOKEN =
        import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN === 'true'
          ? true
          : import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN;
    }

    const useV3 = import.meta.env.VITE_FIREBASE_APPCHECK_PROVIDER === 'v3';
    appCheck = initializeAppCheck(app, {
      provider: useV3
        ? new ReCaptchaV3Provider(recaptchaSiteKey)
        : new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  }

  auth = getAuth(app);
  realtimeDb = getDatabase(app);
  db = getFirestore(app);
}

export async function ensureAnonymousAuth(): Promise<string> {
  if (!auth) {
    throw new Error('Firebase não configurado.');
  }
  if (auth.currentUser) {
    return auth.currentUser.uid;
  }
  const cred = await signInAnonymously(auth);
  return cred.user.uid;
}

export { appCheck, auth, db, realtimeDb };
