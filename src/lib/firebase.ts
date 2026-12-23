import { initializeApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  ReCaptchaV3Provider,
  type AppCheck,
} from 'firebase/app-check';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  inMemoryPersistence,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  setPersistence,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

export const ADMIN_EMAIL = 'yeshashwinin50@gmail.com';

const app = initializeApp(firebaseConfig);

// Optional Firebase App Check spam/bot protection for public forms and API calls.
// Enabled automatically once VITE_FIREBASE_APP_CHECK_SITE_KEY (or recaptchaSiteKey in config) is set.
const appCheckSiteKey = (
  import.meta.env.VITE_FIREBASE_APP_CHECK_SITE_KEY ||
  firebaseConfig.recaptchaSiteKey ||
  ''
).trim();
const appCheckProviderKind = (
  import.meta.env.VITE_FIREBASE_APP_CHECK_PROVIDER || 'v3'
)
  .trim()
  .toLowerCase();

export const appCheck: AppCheck | null =
  typeof window !== 'undefined' && appCheckSiteKey
    ? initializeAppCheck(app, {
        provider:
          appCheckProviderKind === 'enterprise'
            ? new ReCaptchaEnterpriseProvider(appCheckSiteKey)
            : new ReCaptchaV3Provider(appCheckSiteKey),
        isTokenAutoRefreshEnabled: true,
      })
    : null;

export const isAppCheckEnabled = Boolean(appCheck);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function isVerifiedAdmin(user: User | null): boolean {
  if (!user) return false;
  return Boolean(user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL);
}

async function ensureAuthPersistence(): Promise<void> {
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

export async function signInWithGooglePopup(): Promise<User> {
  await ensureAuthPersistence();
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

const SCHOOL_EMAIL_LINK_STORAGE_KEY = 'ts_school_signin_email';

export async function sendSchoolEmailLink(rawEmail: string): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid school email address.');
  }
  const continueUrl = `${window.location.origin}/school-login`;
  await ensureAuthPersistence();
  await sendSignInLinkToEmail(auth, email, {
    url: continueUrl,
    handleCodeInApp: true,
  });
  try {
    window.localStorage.setItem(SCHOOL_EMAIL_LINK_STORAGE_KEY, email);
  } catch {
    // Ignore storage unavailability; user can re-enter email when clicking the link
  }
}

export function isSchoolEmailLinkUrl(url?: string): boolean {
  return isSignInWithEmailLink(auth, url || window.location.href);
}

export function getSavedSchoolEmailForLink(): string {
  try {
    return window.localStorage.getItem(SCHOOL_EMAIL_LINK_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export async function completeSchoolEmailLinkSignIn(
  rawEmail: string,
  url?: string
): Promise<User> {
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter the exact email address the sign-in link was sent to.');
  }
  await ensureAuthPersistence();
  const credential = await signInWithEmailLink(auth, email, url || window.location.href);
  try {
    window.localStorage.removeItem(SCHOOL_EMAIL_LINK_STORAGE_KEY);
  } catch {
    // Ignore storage cleanup error
  }
  return credential.user;
}

export function formatSchoolAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email-link sign-in is not enabled yet. Please ask the site admin to enable Email/Password → Email link (passwordless sign-in) in Firebase Authentication, or use Google sign-in.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/invalid-action-code':
    case 'auth/expired-action-code':
      return 'This sign-in link has expired or was already used. Please request a new link.';
    case 'auth/unauthorized-domain':
      return `Sign-in is blocked for "${hostname}". Add this domain in Firebase Console → Authentication → Settings → Authorized domains (project ${firebaseConfig.projectId}).`;
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in window. Please allow pop-ups for this site, open /school-login in a new tab, or use Email link sign-in.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'The Google sign-in window was closed before finishing. Please try again.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'This browser frame restricts pop-up sign-in. Open /school-login in a new browser tab or use Email link sign-in.';
    case 'auth/quota-exceeded':
    case 'auth/too-many-requests':
      return 'Too many sign-in attempts right now. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network error while signing in. Please check your internet connection and try again.';
    default:
      return formatReadableError(error);
  }
}

export function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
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

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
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

export function isQuotaExceededError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded') || msg.toLowerCase().includes('quota-exceeded');
}

export function formatReadableError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (code === 'storage/unauthorized' || lower.includes('storage/unauthorized')) {
    return 'Upload blocked by Storage security rules. Sign in with the verified admin account and ensure Storage rules are deployed.';
  }
  if (code === 'storage/quota-exceeded' || lower.includes('storage/quota-exceeded')) {
    return 'Firebase Storage quota exceeded. Please try again later or upgrade your storage plan.';
  }
  if (code === 'storage/canceled' || lower.includes('storage/canceled')) {
    return 'File upload was cancelled.';
  }
  if (lower.includes('appcheck') || lower.includes('app-check')) {
    return 'Security verification failed (App Check). Please refresh the page and try again.';
  }

  try {
    const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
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

// Optional manual connection check helper (not called automatically to avoid denied reads on default-deny paths)
export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
