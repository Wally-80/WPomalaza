import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAuth, GoogleAuthProvider, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import { firebaseConfig } from './config';

// Initialize Firebase
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Configure the public site key in Cloudflare only after registering the Web app
// in Firebase App Check. Never enforce until preview metrics and tests pass.
const siteKey = process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY;
if (typeof window !== 'undefined' && siteKey) {
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(siteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

export const db = getFirestore(app);
export const auth = getAuth(app);

// Set persistence to local (keeps user logged in across page reloads and redirects)
if (typeof window !== 'undefined') {
  void setPersistence(auth, browserLocalPersistence).catch(error => {
    console.warn('Firebase Auth persistence unavailable:', error);
  });
}

export const googleProvider = new GoogleAuthProvider();
export const storage = getStorage(app);
export { app };
