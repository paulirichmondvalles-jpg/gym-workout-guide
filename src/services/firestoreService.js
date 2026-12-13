import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase/config'

// ---------------------------------------------------------------------------
// Default user document shape written on first sign-up
// ---------------------------------------------------------------------------
export const DEFAULT_USER_DOC = {
  email: '',
  username: '',
  fullName: '',
  gender: '',
  age: null,
  weight: null,
  weightUnit: 'kg',
  height: null,
  heightUnit: 'cm',
  bodyGoal: '',
  experienceLevel: '',
  photoURL: null,
  isProfileComplete: false,
  workoutPRs: {},
  activeSets: {},
  calendarHistory: {},
  createdAt: null,
  updatedAt: null,
}

// ---------------------------------------------------------------------------
// Create user doc on first sign-up (only if it doesn't exist yet)
// ---------------------------------------------------------------------------
export async function createUserDocIfMissing(uid, email) {
  const ref = doc(db, 'users', uid)
  const snap = await getDoc(ref)
  if (!snap.exists()) {
    await setDoc(ref, {
      ...DEFAULT_USER_DOC,
      email,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
  }
}

// ---------------------------------------------------------------------------
// Load full user doc
// ---------------------------------------------------------------------------
export async function loadUserDoc(uid) {
  const snap = await getDoc(doc(db, 'users', uid))
  return snap.exists() ? snap.data() : null
}

// ---------------------------------------------------------------------------
// PR helpers  —  workoutPRs: { [exerciseId]: string }
// ---------------------------------------------------------------------------
export async function savePR(uid, exerciseId, value) {
  await setDoc(
    doc(db, 'users', uid),
    { workoutPRs: { [exerciseId]: value }, updatedAt: new Date().toISOString() },
    { merge: true }
  )
}

// ---------------------------------------------------------------------------
// Active sets helpers  —  activeSets: { [dayKey_exerciseId]: boolean[] }
// ---------------------------------------------------------------------------
export async function saveActiveSets(uid, storageKey, setsArray) {
  await setDoc(
    doc(db, 'users', uid),
    { activeSets: { [storageKey]: setsArray }, updatedAt: new Date().toISOString() },
    { merge: true }
  )
}

export async function clearActiveSets(uid, storageKey) {
  // Firestore doesn't support deleting a nested key via setDoc merge,
  // so we set it to null and filter on read.
  await setDoc(
    doc(db, 'users', uid),
    { activeSets: { [storageKey]: null }, updatedAt: new Date().toISOString() },
    { merge: true }
  )
}

// ---------------------------------------------------------------------------
// Calendar history helpers  —  calendarHistory: { [YYYY-MM-DD]: status }
// ---------------------------------------------------------------------------
export async function saveCalendarEntry(uid, dateStr, status) {
  await setDoc(
    doc(db, 'users', uid),
    { calendarHistory: { [dateStr]: status }, updatedAt: new Date().toISOString() },
    { merge: true }
  )
}

export async function deleteCalendarEntry(uid, dateStr) {
  await setDoc(
    doc(db, 'users', uid),
    { calendarHistory: { [dateStr]: null }, updatedAt: new Date().toISOString() },
    { merge: true }
  )
}

// ---------------------------------------------------------------------------
// Bulk calendar history sync — replaces entire calendarHistory map
// ---------------------------------------------------------------------------
export async function saveCalendarHistory(uid, history) {
  await setDoc(
    doc(db, 'users', uid),
    { calendarHistory: history, updatedAt: new Date().toISOString() },
    { merge: true }
  )
}
