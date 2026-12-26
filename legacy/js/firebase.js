import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  inMemoryPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  doc,
  getDocFromServer,
  getFirestore,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { getStorage } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js';
import { firebaseConfig } from './firebase-config.js';

export const ADMIN_EMAIL = 'yeshashwinin50@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export { onAuthStateChanged };

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function isVerifiedAdmin(user) {
  if (!user) return false;
  return Boolean(user.emailVerified && user.email && user.email.toLowerCase() === ADMIN_EMAIL);
}

async function ensureAuthPersistence() {
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    try {
      await setPersistence(auth, browserSessionPersistence);
    } catch {
      await setPersistence(auth, inMemoryPersistence);
    }
  }
}

export async function signInWithGooglePopup() {
  await ensureAuthPersistence();
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutUser() {
  await signOut(auth);
}

export function formatReadableError(error) {
  const raw = error instanceof Error ? error.message : String(error);
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
      const op = parsed.operationType ? `${parsed.operationType} ` : '';
      const path = parsed.path ? `(${parsed.path}): ` : '';
      return `${op}${path}${parsed.error}`;
    }
  } catch {
    // Plain error message, return as-is
  }
  return raw || 'Unknown error occurred.';
}

export function formatAuthError(error) {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/unauthorized-domain':
      return `Google sign-in is blocked for "${hostname}". Add this domain in Firebase Console → Authentication → Settings → Authorized domains (project ${firebaseConfig.projectId}).`;
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in window. Please allow pop-ups for this site, or open /admin in a new tab and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'The Google sign-in window was closed before finishing. Please try again.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'This browser frame restricts pop-up sign-in. Open /admin directly in a new browser tab to sign in with Google.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Google Sign-In. Please check your connection and try again.';
    case 'auth/internal-error':
      return `Google sign-in failed (${code}). Ensure pop-ups and third-party cookies are allowed, or open /admin in a new browser tab.`;
    default:
      return formatReadableError(error);
  }
}

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isQuotaExceededError(error) {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded');
}

export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
