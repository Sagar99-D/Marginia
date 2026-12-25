import { initializeApp } from 'firebase/app';
import {
  browserPopupRedirectResolver,
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
}

export function getAuthErrorMessage(err: unknown): { message: string; showNewTabHint: boolean } | null {
  const code =
    typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string'
      ? err.code
      : '';
  const raw = err instanceof Error ? err.message : String(err ?? '');

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return null;
  }
  if (code === 'auth/popup-blocked') {
    return {
      message: 'Your browser blocked the Google sign-in popup. Allow popups for this site or open the app in a new tab.',
      showNewTabHint: true,
    };
  }
  if (code === 'auth/unauthorized-domain') {
    return {
      message: `This domain (${window.location.hostname}) is not authorized for Google sign-in yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.`,
      showNewTabHint: false,
    };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      message: 'Google Sign-In is not enabled for this Firebase project yet. Enable it under Authentication → Sign-in method.',
      showNewTabHint: false,
    };
  }
  if (code === 'auth/web-storage-unsupported' || code === 'auth/third-party-cookie-blocked') {
    return {
      message: 'Browser storage is blocked inside this embedded preview. Open the app in a new tab to sign in with Google.',
      showNewTabHint: true,
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      message: 'Network error while connecting to Google Sign-In. Check your connection and try again.',
      showNewTabHint: false,
    };
  }
  if (code === 'auth/internal-error') {
    return {
      message: 'Google sign-in could not complete in this preview window. Try opening the app in a new tab or allowing third-party cookies.',
      showNewTabHint: true,
    };
  }
  return {
    message: code ? `Sign-in failed (${code}). Please try again.` : raw || 'Sign-in was interrupted. Please try again.',
    showNewTabHint: true,
  };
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
  path: string | null,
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

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
