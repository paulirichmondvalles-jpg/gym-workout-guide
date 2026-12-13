import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Home from './pages/Home'
import WorkoutSession from './pages/WorkoutSession'
import Login from './pages/Login'
import SignUp from './pages/SignUp'
import ForgotPassword from './pages/ForgotPassword'
import ProfileSetup from './pages/ProfileSetup'
import MyProfile from './pages/MyProfile'
import WorkoutCalendar from './pages/WorkoutCalendar'
import { useState, useEffect, createContext, useContext, useRef } from 'react'
import { createUserDocIfMissing, saveCalendarHistory } from './services/firestoreService'
import { auth } from './firebase/config'

const SessionStatusContext = createContext(null)

export const useSessionStatus = () => useContext(SessionStatusContext)

function ProtectedRoute({ children }) {
  const { isAuthenticated, isProfileComplete, loading } = useAuth()
  if (loading) return null
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (!isProfileComplete) return <Navigate to="/profile-setup" replace />
  return children
}

function ProfileSetupRoute({ children }) {
  const { isAuthenticated, isProfileComplete, loading } = useAuth()
  if (loading) return null
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (isProfileComplete) return <Navigate to="/" replace />
  return children
}

function AuthRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return null
  return isAuthenticated ? <Navigate to="/" replace /> : children
}

export const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
export const DAY_KEY_MAP = {
  Sunday: 'sun', Monday: 'mon', Tuesday: 'tue', Wednesday: 'wed',
  Thursday: 'thu', Friday: 'fri', Saturday: 'sat'
}
export const DAY_KEY_REVERSE = {
  sun: 'Sunday', mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday',
  thu: 'Thursday', fri: 'Friday', sat: 'Saturday'
}

export default function App() {
  const { user } = useAuth()
  const [sessionStatus, setSessionStatus] = useState({})
  const isInitialLoad = useRef(true)

  // On auth change: load calendarHistory from Firestore (via user.profile),
  // fall back to localStorage weekday keys for the Home strip
  useEffect(() => {
    isInitialLoad.current = true
    if (!user) {
      try {
        const stored = localStorage.getItem('session_status_guest')
        setSessionStatus(stored ? JSON.parse(stored) : {})
      } catch {
        setSessionStatus({})
      }
      isInitialLoad.current = false
      return
    }
    // calendarHistory comes from Firestore via AuthContext onSnapshot (user.profile)
    const history = user?.profile?.calendarHistory || {}
    // Merge with localStorage weekday keys (mon/tue/etc.) for the Home strip
    const lsKey = `session_status_${user.uid}`
    let lsData = {}
    try { lsData = JSON.parse(localStorage.getItem(lsKey) || '{}') } catch {}
    // Firestore date keys take precedence; weekday keys come from localStorage
    const weekdayKeys = ['sun','mon','tue','wed','thu','fri','sat']
    const weekdayEntries = Object.fromEntries(
      Object.entries(lsData).filter(([k]) => weekdayKeys.includes(k))
    )
    // Filter out null values Firestore may store for deleted entries
    const cleanHistory = Object.fromEntries(
      Object.entries(history).filter(([, v]) => v !== null)
    )
    setSessionStatus({ ...weekdayEntries, ...cleanHistory })
    isInitialLoad.current = false
  }, [user])

  // Persist weekday keys to localStorage (for Home strip) on every change after initial load
  useEffect(() => {
    if (isInitialLoad.current) return
    try {
      const key = user ? `session_status_${user.uid}` : 'session_status_guest'
      localStorage.setItem(key, JSON.stringify(sessionStatus))
    } catch {}
  }, [sessionStatus, user])

  // Sync sessionStatus calendarHistory (date keys) to Firestore users/{uid}
  useEffect(() => {
    if (isInitialLoad.current || !user) return
    const calendarHistory = {}
    Object.entries(sessionStatus).forEach(([key, value]) => {
      // Date keys match YYYY-MM-DD pattern
      if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
        calendarHistory[key] = value
      }
    })
    // Skip if Firestore already has the same data (prevents loop from snapshot re-init)
    const existing = user?.profile?.calendarHistory || {}
    const existingClean = Object.fromEntries(
      Object.entries(existing).filter(([, v]) => v !== null)
    )
    if (JSON.stringify(calendarHistory) === JSON.stringify(existingClean)) return
    saveCalendarHistory(user.uid, calendarHistory).catch((err) => {
      console.error('Firestore calendarHistory sync error:', err)
    })
  }, [sessionStatus, user, isInitialLoad.current])

  const value = {
    sessionStatus,
    setSessionStatus,
    DAY_KEYS,
    DAY_KEY_MAP,
    DAY_KEY_REVERSE,
  }

  return (
    <SessionStatusContext.Provider value={value}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
          <Route path="/signup" element={<AuthRoute><SignUp /></AuthRoute>} />
          <Route path="/forgot-password" element={<AuthRoute><ForgotPassword /></AuthRoute>} />
          <Route path="/profile-setup" element={<ProfileSetupRoute><ProfileSetup /></ProfileSetupRoute>} />
          <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><MyProfile /></ProtectedRoute>} />
          <Route path="/workout/:type/:day" element={<ProtectedRoute><WorkoutSession /></ProtectedRoute>} />
          <Route path="/calendar" element={<ProtectedRoute><WorkoutCalendar /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </SessionStatusContext.Provider>
  )
}
