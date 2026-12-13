/**
 * Authentication Service Layer
 * Firebase-ready architecture with localStorage fallback.
 * 
 * To switch to Firebase:
 * 1. Uncomment the Firebase SDK imports at the top
 * 2. Fill in your .env VITE_FIREBASE_* variables
 * 3. Set AUTH_MODE = 'firebase'
 * 4. Uncomment the Firebase implementation blocks inside each function
 */

import {
  signInWithPopup,
  signInWithRedirect,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  browserLocalPersistence,
  setPersistence,
  getRedirectResult,
} from "firebase/auth";
import { GoogleAuthProvider } from "firebase/auth";
import { auth, db, googleProvider } from "../firebase/config";
import { doc, setDoc, updateDoc, getDoc } from "firebase/firestore";
import { createUserDocIfMissing } from "./firestoreService";
// ---------------------------------------------------------------------------
// Auth mode switcher
// ---------------------------------------------------------------------------
export const AUTH_MODE = 'firebase';

// ---------------------------------------------------------------------------
// LocalStorage keys
// ---------------------------------------------------------------------------
const LS_USERS = 'gym_users';
const LS_SESSION = 'gym_session';

// ---------------------------------------------------------------------------
// Default profile schema (Firebase Firestore-ready)
// ---------------------------------------------------------------------------
export const DEFAULT_PROFILE = {
  username: '',
  fullName: '',
  gender: '', // 'male' | 'female' | 'prefer_not_to_say'
  age: null,
  weight: null,
  weightUnit: 'kg', // 'kg' | 'lbs'
  height: null,
  heightUnit: 'cm', // 'cm' | 'ft'
  bodyGoal: '', // 'lean_bulk' | 'fat_loss' | 'recomposition' | 'strength' | 'general'
  experienceLevel: '', // 'beginner' | 'intermediate' | 'advanced'
  createdAt: null,
  updatedAt: null
};

// ---------------------------------------------------------------------------
// Auth Service Functions
// ---------------------------------------------------------------------------

const delay = (ms = 300) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Sign in with Google.
 * Tries signInWithPopup first (desktop-friendly). If popup is blocked
 * (common on mobile Safari), falls back to signInWithRedirect which
 * works on mobile browsers without popups.
 * After redirect, call getRedirectResult() on app load to retrieve the user.
 */
export async function loginWithGoogle() {
  // Set persistence non-blocking so it never blocks the direct user gesture
  // that mobile browsers require for popups to open.
  setPersistence(auth, browserLocalPersistence).catch(() => {});
  try {
    const result = await signInWithPopup(auth, googleProvider);
    await createUserDocIfMissing(result.user.uid, result.user.email);
    return mapFirebaseUser(result.user);
  } catch (error) {
    if (error.code === 'auth/popup-blocked') {
      // Fallback to redirect for mobile Safari (popups blocked)
      await setPersistence(auth, browserLocalPersistence);
      await signInWithRedirect(auth, googleProvider);
      // signInWithRedirect redirects the user away.
      // The result is handled by getRedirectResult() on app load.
      return null;
    }
    throw error;
  }
}

/**
 * Register with Google (Firebase: signInWithPopup then create user doc)
 * LocalStorage fallback: same as loginWithGoogle (Google user already exists)
 */
export async function registerWithGoogle() {
  return await loginWithGoogle();
}

/**
 * Sign in with Email & Password (Firebase: signInWithEmailAndPassword)
 * LocalStorage fallback: checks registered users in localStorage
 */
export async function loginWithEmail(email, password) {
  await setPersistence(auth, browserLocalPersistence);
  const result = await signInWithEmailAndPassword(auth, email, password);
  return mapFirebaseUser(result.user);
}

/**
 * Register with Email & Password (Firebase: createUserWithEmailAndPassword)
 * LocalStorage fallback: creates new user in localStorage
 */
export async function registerWithEmail(displayName, email, password) {
  await setPersistence(auth, browserLocalPersistence);
  const result = await createUserWithEmailAndPassword(auth, email, password);
  // Create Firestore user doc with all default fields on first sign-up
  await createUserDocIfMissing(result.user.uid, email)
  return mapFirebaseUser(result.user);
}

/**
 * Send Password Reset Email (Firebase: sendPasswordResetEmail)
 * LocalStorage fallback: verifies account exists, returns success
 * Set QUICK_LOCAL_RESET = true to also update password immediately (offline testing)
 */
export async function sendResetEmail(email, quickLocalReset = false, newPassword = null) {
  await sendPasswordResetEmail(auth, email);
  return { success: true, message: `Password reset link sent to ${email}` };
}

/**
 * Update user profile (Firebase: updateDoc in Firestore users/{uid})
 * LocalStorage fallback: updates user in gym_users and session
 */
export async function updateProfile(uid, profileData) {
  const userDoc = doc(db, 'users', uid);
  await setDoc(userDoc, { ...profileData, updatedAt: new Date().toISOString(), isProfileComplete: true }, { merge: true });
  return { profile: { ...profileData }, isProfileComplete: true };
}

/**
 * Sign out (Firebase: signOut)
 * LocalStorage fallback: clears session
 */
export async function logoutUser() {
  await signOut(auth);
}

/**
 * Auth state change listener (Firebase: onAuthStateChanged)
 * LocalStorage fallback: checks session on init, returns current user or null
 */
// ---------------------------------------------------------------------------
// Default seed user (always available for testing)
// ---------------------------------------------------------------------------
const SEED_USER = {
  uid: 'local_mon',
  displayName: 'Mon',
  email: 'mon@email.com',
  password: 'mon123',
  photoURL: null,
  emailVerified: false,
  provider: 'password',
  createdAt: '2024-01-01T00:00:00.000Z',
  profile: {
    ...DEFAULT_PROFILE,
    username: 'mon',
    fullName: 'Mon',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  },
  isProfileComplete: false,
};

function seedDefaultUsers() {
  const users = JSON.parse(localStorage.getItem(LS_USERS) || '[]');
  if (!users.find(u => u.uid === SEED_USER.uid)) {
    localStorage.setItem(LS_USERS, JSON.stringify([...users, SEED_USER]));
  }
}

export function onAuthStateChange(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      callback(null);
      return;
    }
    const mappedUser = mapFirebaseUser(user);
    try {
      const userDocRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userDocRef);
      if (userSnap.exists()) {
        const data = userSnap.data();
        mappedUser.profile = { ...mappedUser.profile, ...data };
        mappedUser.isProfileComplete = data.isProfileComplete === true;
      }
    } catch (err) {
      // ignore Firestore errors; user will default to incomplete profile
    }
    callback(mappedUser);
  });
}

// ---------------------------------------------------------------------------
// Helper: Map Firebase user object to our app schema
// ---------------------------------------------------------------------------
export function mapFirebaseUser(firebaseUser) {
  return {
    uid: firebaseUser.uid,
    displayName: firebaseUser.displayName,
    email: firebaseUser.email,
    photoURL: firebaseUser.photoURL || null,
    emailVerified: firebaseUser.emailVerified,
    provider: firebaseUser.providerData?.[0]?.providerId || 'unknown',
    createdAt: firebaseUser.metadata?.creationTime || new Date().toISOString(),
    profile: {
      username: '',
      fullName: firebaseUser.displayName || '',
      gender: '',
      age: null,
      weight: null,
      weightUnit: 'kg',
      height: null,
      heightUnit: 'cm',
      bodyGoal: '',
      experienceLevel: '',
    },
    isProfileComplete: false,
  };
}

export { getRedirectResult };