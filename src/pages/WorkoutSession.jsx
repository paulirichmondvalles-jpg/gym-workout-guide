import { useParams, useNavigate } from 'react-router-dom'
import { useRef, useCallback, useState, useEffect } from 'react'
import { WORKOUTS, ACCENT, SCHEDULE } from '../data/workouts'
import ExerciseCard from '../components/ExerciseCard'
import { useSessionStatus, DAY_KEY_MAP } from '../App'
import { useAuth } from '../context/AuthContext'
import { saveCalendarEntry, deleteCalendarEntry } from '../services/firestoreService'
import { useToast } from '../context/ToastContext'

function todayDateStr() {
  const d = new Date()
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`
}

const DAY_PAIRS = {
  push: 'Monday & Thursday',
  pull: 'Tuesday & Friday',
  legs: 'Wednesday & Saturday',
}

export default function WorkoutSession() {
  const { type, day } = useParams()
  const navigate = useNavigate()
  const workout = WORKOUTS[type]

  if (!workout) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-zinc-400">Workout not found.</p>
      </div>
    )
  }

  const { user } = useAuth()
  const { sessionStatus, setSessionStatus } = useSessionStatus()
  // Per-day tracking: status is keyed by day key (mon, tue, wed, ...) to stay in sync with Home
  const dayKey = DAY_KEY_MAP[day ? day.charAt(0).toUpperCase() + day.slice(1) : '']

  const ac = ACCENT[workout.accentColor]
  const cardRefs = useRef([])

  // Single active rest timer across all exercises in this session
  const [activeTimerExerciseId, setActiveTimerExerciseId] = useState(null)

  const handleTimerStart = useCallback((startedExerciseId) => {
    setActiveTimerExerciseId(startedExerciseId)
    // Pause any other running timers (preserving their remaining time)
    cardRefs.current.forEach((ref, i) => {
      const ex = workout.exercises[i]
      if (ref && ref.pauseTimer && ex.id !== startedExerciseId) {
        ref.pauseTimer()
      }
    })
  }, [workout.exercises])

  const getSessionCompletion = useCallback(() => {
    let totalSets = 0
    let checkedSets = 0
    cardRefs.current.forEach(handle => {
      if (handle) {
        totalSets += handle.getTotalSets()
        checkedSets += handle.getCompletedCount()
      }
    })
    return { totalSets, checkedSets }
  }, [])

  const resetAllSets = useCallback(() => {
    cardRefs.current.forEach(handle => handle?.resetSets())
  }, [])

  const handleDone = useCallback(() => {
    if (!day || !dayKey) {
      navigate('/')
      return
    }

    const { totalSets, checkedSets } = getSessionCompletion()

    let status
    if (checkedSets === 0) {
      status = 'missed'
    } else if (checkedSets === totalSets) {
      status = 'done'
    } else {
      status = 'partial'
    }

    const dateStr = todayDateStr()

    // Write to localStorage (Home strip + calendar storage event)
    const lsKey = user ? `session_status_${user.uid}` : 'session_status_guest'
    try {
      const stored = JSON.parse(localStorage.getItem(lsKey) || '{}')
      stored[dayKey] = status
      stored[dateStr] = status
      localStorage.setItem(lsKey, JSON.stringify(stored))
    } catch {}

    // Write to Firestore calendarHistory
    if (user) {
      saveCalendarEntry(user.uid, dateStr, status).catch(() => {})
    }

    setSessionStatus(prev => ({ ...prev, [dayKey]: status, [dateStr]: status }))
    navigate('/')
  }, [day, dayKey, navigate, getSessionCompletion, setSessionStatus, user])

  const { show: showToast } = useToast()

  const handleReset = useCallback(() => {
    resetAllSets()
    showToast('Sets have been reset', { type: 'success' })

    const dateStr = todayDateStr()

    // Remove from localStorage
    const lsKey = user ? `session_status_${user.uid}` : 'session_status_guest'
    try {
      const stored = JSON.parse(localStorage.getItem(lsKey) || '{}')
      delete stored[dayKey]
      delete stored[dateStr]
      localStorage.setItem(lsKey, JSON.stringify(stored))
    } catch {}

    // Remove from Firestore calendarHistory
    if (user) {
      deleteCalendarEntry(user.uid, dateStr).catch(() => {})
    }

    setSessionStatus(prev => {
      const next = { ...prev }
      delete next[dayKey]
      delete next[dateStr]
      return next
    })
  }, [dayKey, resetAllSets, setSessionStatus, user])

  return (
    <div className="min-h-screen max-w-lg mx-auto">
      {/* Sticky header */}
      <div className="sticky top-0 z-10 bg-zinc-950/90 backdrop-blur border-b border-zinc-800 px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => navigate('/')}
          className="shrink-0 flex items-center gap-1.5 text-sm font-semibold text-zinc-400 hover:text-zinc-100 active:text-zinc-300 transition-colors"
        >
          ‹ Schedule
        </button>
        <div className="flex-1 min-w-0 text-right">
          <p className="text-[10px] font-bold tracking-widest uppercase text-zinc-500 truncate">{DAY_PAIRS[type]}</p>
          <p className={`text-sm font-black truncate ${ac.title}`}>{workout.label} — {workout.subtitle}</p>
        </div>
      </div>

      {/* Exercise list */}
      <div className="px-4 py-6 flex flex-col gap-4">
        {workout.exercises.length === 0 ? (
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-8 text-center">
            <p className="text-4xl mb-3">🏗️</p>
            <p className="text-zinc-300 font-semibold">No exercises yet</p>
            <p className="text-zinc-500 text-sm mt-1">
              Open <code className="text-zinc-400">src/data/workouts.js</code> and add your exercises to the <code className="text-zinc-400">{type}</code> array.
            </p>
          </div>
        ) : (
          workout.exercises.map((ex, i) => (
            <ExerciseCard
              key={ex.id}
              ref={el => (cardRefs.current[i] = el)}
              exercise={ex}
              index={i}
              dayKey={dayKey}
              accentColor={workout.accentColor}
              activeTimerExerciseId={activeTimerExerciseId}
              onTimerStart={handleTimerStart}
            />
          ))
        )}
      </div>

      {/* Bottom action bar */}
      <div className="px-4 pb-8 flex items-center justify-between gap-3">
        <button
          onClick={handleReset}
          className="flex-1 flex items-center justify-center gap-2 text-xs font-bold text-orange-400 bg-orange-500/10 border border-orange-500/30 rounded-xl px-4 py-3 hover:bg-orange-500/20 transition-colors"
        >
          ↻ Start Over
        </button>
        <button
          onClick={handleDone}
          className="flex-1 flex items-center justify-center gap-2 text-xs font-bold text-white bg-emerald-500 border border-emerald-500 rounded-xl px-4 py-3 hover:bg-emerald-400 transition-colors"
        >
          Log Session ✓
        </button>
      </div>

      {/* Educational / Attribution Footer */}
      <p className="px-4 pb-8 text-[10px] text-zinc-600 text-center leading-relaxed">
        Exercise demonstration videos belong to their respective owners and are
        shared strictly for personal fitness and educational guidance.
      </p>
    </div>
  )
}
