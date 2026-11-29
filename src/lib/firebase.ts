import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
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
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

export interface StoredUserPreferences {
  selectedCityId: string;
  householdType: string;
  childrenGroup: string;
  commuteMethod: string;
  plannedActivities: string[];
  alertEnabled: boolean;
  aqiThreshold: number;
  sensitiveKids: boolean;
}

export async function loadUserPreferences(uid: string): Promise<StoredUserPreferences | null> {
  const path = `userPreferences/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'userPreferences', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      selectedCityId: String(data.selectedCityId || 'delhi-ncr'),
      householdType: String(data.householdType || 'Nuclear Family with Children'),
      childrenGroup: String(data.childrenGroup || 'School-age (6-14 yrs)'),
      commuteMethod: String(data.commuteMethod || 'Metro / Public Transit'),
      plannedActivities: Array.isArray(data.plannedActivities)
        ? data.plannedActivities.slice(0, 10).map(String)
        : ['School Drop-off', 'Kids Outdoor Sports'],
      alertEnabled: Boolean(data.alertEnabled ?? true),
      aqiThreshold: Number.isInteger(data.aqiThreshold) ? data.aqiThreshold : 200,
      sensitiveKids: Boolean(data.sensitiveKids ?? true)
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPreferences(
  uid: string,
  prefs: StoredUserPreferences
): Promise<void> {
  const path = `userPreferences/${uid}`;
  const docRef = doc(db, 'userPreferences', uid);

  const sanitized = {
    selectedCityId: prefs.selectedCityId.slice(0, 64),
    householdType: prefs.householdType.slice(0, 80),
    childrenGroup: prefs.childrenGroup.slice(0, 40),
    commuteMethod: prefs.commuteMethod.slice(0, 50),
    plannedActivities: prefs.plannedActivities.map((a) => a.slice(0, 60)).slice(0, 10),
    alertEnabled: Boolean(prefs.alertEnabled),
    aqiThreshold: Math.min(400, Math.max(50, Math.round(prefs.aqiThreshold))),
    sensitiveKids: Boolean(prefs.sensitiveKids)
  };

  try {
    const existing = await getDoc(docRef);
    if (!existing.exists()) {
      await setDoc(docRef, {
        ownerId: uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      await updateDoc(docRef, {
        ...sanitized,
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      path
    );
  }
}
