import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Auth, GoogleAuthProvider, getAuth } from 'firebase/auth';
import { Firestore, doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import appletConfig from '../../firebase-applet-config.json';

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

interface ResolvedFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
}

function resolveFirebaseConfig(): ResolvedFirebaseConfig | null {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

  // Allow explicit VITE_FIREBASE_* env overrides if provided; otherwise fall back to provisioned applet config
  const apiKey = (env.VITE_FIREBASE_API_KEY || appletConfig?.apiKey || '').trim();
  const authDomain = (env.VITE_FIREBASE_AUTH_DOMAIN || appletConfig?.authDomain || '').trim();
  const projectId = (env.VITE_FIREBASE_PROJECT_ID || appletConfig?.projectId || '').trim();
  const storageBucket = (env.VITE_FIREBASE_STORAGE_BUCKET || appletConfig?.storageBucket || '').trim();
  const messagingSenderId = (
    env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    appletConfig?.messagingSenderId ||
    ''
  ).trim();
  const appId = (env.VITE_FIREBASE_APP_ID || appletConfig?.appId || '').trim();
  const firestoreDatabaseId = (
    env.VITE_FIREBASE_DATABASE_ID ||
    appletConfig?.firestoreDatabaseId ||
    ''
  ).trim();

  if (
    !apiKey ||
    !projectId ||
    !appId ||
    projectId === 'remixed-project-id' ||
    apiKey.startsWith('MY_')
  ) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
    firestoreDatabaseId: firestoreDatabaseId || undefined,
  };
}

const resolvedConfig = resolveFirebaseConfig();

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let googleProviderInstance: GoogleAuthProvider | null = null;

if (resolvedConfig) {
  try {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(resolvedConfig);
    authInstance = getAuth(app);
    dbInstance = resolvedConfig.firestoreDatabaseId
      ? getFirestore(app, resolvedConfig.firestoreDatabaseId)
      : getFirestore(app);
    googleProviderInstance = new GoogleAuthProvider();
    googleProviderInstance.setCustomParameters({ prompt: 'select_account' });
  } catch (err) {
    console.warn('Firebase init failed, falling back to Guest Mode:', err);
    app = null;
    authInstance = null;
    dbInstance = null;
    googleProviderInstance = null;
  }
}

export const isFirebaseConfigured = Boolean(app && authInstance && dbInstance);
export const firebaseApp = app;
export const auth = authInstance;
export const db = dbInstance;
export const googleProvider = googleProviderInstance;

// Startup connectivity check per firebase-integration-rpc reference
async function testConnection(): Promise<void> {
  if (!dbInstance) return;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    // Permission-denied on /test/connection is expected under default-deny rules and confirms network reachability
  }
}

if (typeof window !== 'undefined' && isFirebaseConfigured) {
  void testConnection();
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = authInstance?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validation synchronicity helpers aligned with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  DISPLAY_NAME_MAX: 80,
  EMAIL_MAX: 254,
  COMPLETED_NODES_MAX: 100,
  UNIT_PROGRESS_SESSIONS_MAX: 5,
  LEVEL_ID_MAX: 32,
  UNIT_ID_MAX: 64,
  HANZI_MAX: 32,
  PINYIN_MAX: 64,
  MEANING_MAX: 160,
  RADICAL_MAX: 64,
  PHONETIC_MAX: 64,
  MNEMONIC_MAX: 500,
  MAX_XP: 1000000,
  MAX_HEARTS: 10,
  MAX_STREAK: 36500,
  EASE_MIN: 1.3,
  EASE_MAX: 5.0,
} as const;

export function sanitizeId(raw: string, fallback = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}
