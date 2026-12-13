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
  // derive weekday keys from current-week date entries so Firestore is the
  // single source of truth across all devices.
  useEffect(() => {
    isInitialLoad.current = true
    if (!user) {
      try {
        const stored = localStorage.getItem('session_status_guest')
        setSessionStatus(stored ? JSON.parse(stored) : {})
      } catch {
        setSessionStatus({})
      }
      setTimeout(() => { isInitialLoad.current = false }, 0)
      return
    }

    // calendarHistory comes from Firestore via AuthContext onSnapshot (user.profile)
    const history = user?.profile?.calendarHistory || {}

    // Filter out null values Firestore may store for deleted entries
    const cleanHistory = Object.fromEntries(
      Object.entries(history).filter(([, v]) => v !== null)
    )

    // Derive weekday keys (mon/tue/etc.) from current-week date entries in Firestore
    // so the Home week strip reflects cloud data on any device
    const DAY_KEY_FROM_JS = ['sun','mon','tue','wed','thu','fri','sat']
    const now = new Date()
    const currentSunday = new Date(now)
    currentSunday.setDate(now.getDate() - now.getDay())
    currentSunday.setHours(0, 0, 0, 0)

    const derivedWeekdayKeys = {}
    for (let i = 0; i < 7; i++) {
      const d = new Date(currentSunday)
      d.setDate(currentSunday.getDate() + i)
      const dateStr = `${d.getFullYear()}-${(d.getMonth()+1).toString().padStart(2,'0')}-${d.getDate().toString().padStart(2,'0')}`
      if (cleanHistory[dateStr]) {
        derivedWeekdayKeys[DAY_KEY_FROM_JS[i]] = cleanHistory[dateStr]
      }
    }

    setSessionStatus({ ...cleanHistory, ...derivedWeekdayKeys })
    // Defer so sync effects don't fire before initial hydration settles
    setTimeout(() => { isInitialLoad.current = false }, 0)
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
  // Only fires when a date key actually changes value — prevents write loops
  const lastSyncedRef = useRef('{}')
  useEffect(() => {
    if (isInitialLoad.current || !user) return
    const calendarHistory = {}
    Object.entries(sessionStatus).forEach(([key, value]) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
        calendarHistory[key] = value
      }
    })
    if (Object.keys(calendarHistory).length === 0) return
    const serialized = JSON.stringify(calendarHistory)
    if (serialized === lastSyncedRef.current) return
    lastSyncedRef.current = serialized
    saveCalendarHistory(user.uid, calendarHistory).catch((err) => {
      console.error('Firestore calendarHistory sync error:', err)
    })
  }, [sessionStatus, user])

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
