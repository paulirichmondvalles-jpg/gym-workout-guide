import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import {
  loginWithGoogle,
  loginWithEmail,
  registerWithEmail,
  sendResetEmail,
  logoutUser,
  onAuthStateChange,
  updateProfile,
  mapFirebaseUser
} from '../services/authService'
import { getRedirectResult, onAuthStateChanged } from 'firebase/auth'
import { auth } from '../firebase/config'
import { doc, getDoc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase/config'
import { createUserDocIfMissing } from '../services/firestoreService'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { storage } from '../firebase/config'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    let redirectDone = false
    let authStateDone = false
    let snapshotUnsubscribe = null

    const tryFinish = () => {
      if (redirectDone && authStateDone && !cancelled) {
        setLoading(false)
      }
    }

    // Step 1: Resolve any pending Google redirect (mobile Safari / popup-blocked)
    getRedirectResult(auth)
      .then(async (result) => {
        redirectDone = true
        if (result?.user && !cancelled) {
          try {
            await createUserDocIfMissing(result.user.uid, result.user.email)
          } catch {}
        }
        tryFinish()
      })
      .catch((error) => {
        redirectDone = true
        if (error.code !== 'auth/no-redirect-result' && !cancelled) {
          console.error('Google redirect error:', error)
        }
        tryFinish()
      })

    // Step 2: Listen for Firebase auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      authStateDone = true
      if (!firebaseUser) {
        // Clean up Firestore snapshot listener on logout
        if (snapshotUnsubscribe) {
          snapshotUnsubscribe()
          snapshotUnsubscribe = null
        }
        setUser(null)
        tryFinish()
        return
      }
      const mappedUser = mapFirebaseUser(firebaseUser)
      setUser(mappedUser)

      // Step 3: Real-time Firestore listener for cross-device sync
      // Keeps profile, calendarHistory, activeSets, workoutPRs live-synced
      const userDocRef = doc(db, 'users', firebaseUser.uid)
      snapshotUnsubscribe = onSnapshot(
        userDocRef,
        (snapshot) => {
          if (snapshot.exists() && !cancelled) {
            const data = snapshot.data()
            setUser(prev => ({
              ...prev,
              profile: {
                ...prev.profile,
                ...data,
              },
              isProfileComplete: data.isProfileComplete === true,
              updatedAt: data.updatedAt || prev.updatedAt,
            }))
          }
        },
        (error) => {
          console.error('Firestore onSnapshot error:', error)
        }
      )

      tryFinish()
    })

    return () => {
      cancelled = true
      if (snapshotUnsubscribe) {
        snapshotUnsubscribe()
      }
      unsubscribe()
    }
  }, [])

  const handleLoginWithGoogle = useCallback(async () => {
    return await loginWithGoogle()
  }, [])

  const handleLoginWithEmail = useCallback(async (email, password) => {
    return await loginWithEmail(email, password)
  }, [])

  const handleRegisterWithEmail = useCallback(async (displayName, email, password) => {
    return await registerWithEmail(displayName, email, password)
  }, [])

  const handleResetPassword = useCallback(async (email, quickLocalReset = false, newPassword = null) => {
    return await sendResetEmail(email, quickLocalReset, newPassword)
  }, [])

  const handleUpdateProfile = useCallback(async (uid, profileData) => {
    const { profile, isProfileComplete } = await updateProfile(uid, profileData)
    setUser(prev => ({
      ...prev,
      profile: { ...prev.profile, ...profile },
      isProfileComplete: true,
    }))
  }, [])

  const uploadProfilePhoto = useCallback(async (file) => {
    if (!user) throw new Error('No user logged in')
    const fileRef = ref(storage, `profile_photos/${user.uid}/${Date.now()}_${file.name}`)
    await uploadBytes(fileRef, file)
    const photoURL = await getDownloadURL(fileRef)
    await updateProfile(user.uid, { photoURL })
    setUser(prev => ({
      ...prev,
      photoURL,
      profile: { ...prev.profile, photoURL },
    }))
    return photoURL
  }, [user, updateProfile])

  const handleLogout = useCallback(async () => {
    await logoutUser()
    // Clean Logout Isolation: clear user-specific localStorage so the next
    // login hydrates fresh from Firestore users/{uid} rather than stale data
    if (user?.uid) {
      localStorage.removeItem(`session_status_${user.uid}`)
    }
    localStorage.removeItem('session_status_guest')
    setUser(null)
  }, [user])

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    isProfileComplete: user?.isProfileComplete || false,
    loginWithGoogle: handleLoginWithGoogle,
    loginWithEmail: handleLoginWithEmail,
    registerWithEmail: handleRegisterWithEmail,
    resetPassword: handleResetPassword,
    updateProfile: handleUpdateProfile,
    uploadProfilePhoto,
    logout: handleLogout
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)