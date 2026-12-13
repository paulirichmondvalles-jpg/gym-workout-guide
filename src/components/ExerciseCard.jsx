import { useState, useEffect, useRef, useCallback, forwardRef, useImperativeHandle } from 'react'
import VideoSection from './VideoSection'
import { ACCENT } from '../data/workouts'
import { useAuth } from '../context/AuthContext'
import { useSessionStatus } from '../App'
import { savePR as fsSavePR, saveActiveSets, clearActiveSets, saveCalendarEntry, deleteCalendarEntry } from '../services/firestoreService'

export default forwardRef(function ExerciseCard({ exercise, index, accentColor, dayKey, activeTimerExerciseId, onTimerStart }, ref) {
  const ac = ACCENT[accentColor]
  const { user } = useAuth()
  const { sessionStatus, setSessionStatus } = useSessionStatus()
  const prKey = user ? `pr_${user.uid}_${exercise.id}` : `pr_${exercise.id}`

  // PR: prefer Firestore value from user doc, fall back to localStorage
  const [pr, setPr] = useState(() => localStorage.getItem(prKey) || exercise.defaultPR)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(pr)

  useEffect(() => {
    const firestorePR = user?.profile?.workoutPRs?.[exercise.id]
    if (firestorePR) {
      setPr(firestorePR)
      setDraft(firestorePR)
      localStorage.setItem(prKey, firestorePR)
    }
  }, [user?.uid]) // eslint-disable-line react-hooks/exhaustive-deps

  // Set tracker — persisted per user / day
  const storageKey = user
    ? `gym_sets_${user.uid}_${dayKey || 'unknown'}_${exercise.id}`
    : `gym_sets_guest_${dayKey || 'unknown'}_${exercise.id}`

  const [completedSets, setCompletedSets] = useState(() => {
    const firestoreSets = user?.profile?.activeSets?.[storageKey]
    if (Array.isArray(firestoreSets)) return firestoreSets
    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) return parsed
      }
    } catch {}
    return new Array(exercise.sets || 1).fill(false)
  })
  const completedSetsRef = useRef(completedSets)
  useEffect(() => { completedSetsRef.current = completedSets }, [completedSets])

  // Rest timer state (timestamp-based for sleep-safe countdown)
  const [endTime, setEndTime] = useState(null)
  const [isTimerRunning, setIsTimerRunning] = useState(false)
  const [selectedDuration, setSelectedDuration] = useState(0)
  const [remaining, setRemaining] = useState(0)
  const [notificationRequested, setNotificationRequested] = useState(false)
  const [alarmPlaying, setAlarmPlaying] = useState(false)
  const timerRef = useRef(null)
  const audioCtxRef = useRef(null)
  const visibilityRef = useRef(null)
  const prInputRef = useRef(null)

  const parseRestSeconds = useCallback((restStr) => {
    const match = restStr.match(/(\d+(?:\.\d+)?)\s*–\s*(\d+(?:\.\d+)?)\s*min/)
    if (match) return parseFloat(match[2]) * 60
    const match2 = restStr.match(/(\d+(?:\.\d+)?)\s*min/)
    if (match2) return parseFloat(match2[1]) * 60
    return 120
  }, [])

  const timerStorageKey = useCallback(() => `rest_timer_${exercise.id}`, [exercise.id])

  const playAlarm = useCallback((exName) => {
    setAlarmPlaying(true)
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)()
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') ctx.resume()
    const now = ctx.currentTime
    const beepFreqs = [880, 1046, 880]
    beepFreqs.forEach((freq, i) => {
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()
      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)
      const startTime = now + i * 0.15
      oscillator.frequency.setValueAtTime(freq, startTime)
      oscillator.frequency.exponentialRampToValueAtTime(freq * 0.5, startTime + 0.15)
      gainNode.gain.setValueAtTime(0.3, startTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.15)
      oscillator.start(startTime)
      oscillator.stop(startTime + 0.15)
    })
    if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 400])
    if (Notification.permission === 'granted') {
      new Notification('Rest Time Complete! 💪', {
        body: `Time for your next set on ${exName}!`,
        icon: '/logo.png',
        vibrate: [300, 150, 300],
        tag: `rest-${exercise.id}`,
        renotify: true,
      })
    } else if (Notification.permission === 'default' && !notificationRequested) {
      setNotificationRequested(true)
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') {
          new Notification('Rest Time Complete! 💪', {
            body: `Time for your next set on ${exName}!`,
            icon: '/logo.png',
            vibrate: [300, 150, 300],
            tag: `rest-${exercise.id}`,
          })
        }
      })
    }
  }, [exercise.id, exercise.name, notificationRequested])

  const stopAlarm = useCallback(() => { setAlarmPlaying(false) }, [])

  useEffect(() => {
    const defaultSeconds = parseRestSeconds(exercise.rest)
    const stored = localStorage.getItem(timerStorageKey())
    let initialEndTime = null
    if (stored) {
      try {
        const { endTime: storedEndTime } = JSON.parse(stored)
        if (storedEndTime > Date.now()) {
          initialEndTime = storedEndTime
        } else {
          playAlarm(exercise.name)
          localStorage.removeItem(timerStorageKey())
        }
      } catch {}
    }
    setSelectedDuration(defaultSeconds)
    if (!initialEndTime) {
      setEndTime(null)
      setRemaining(defaultSeconds)
    } else {
      setEndTime(initialEndTime)
      setRemaining(Math.max(0, Math.ceil((initialEndTime - Date.now()) / 1000)))
      setIsTimerRunning(true)
    }
  }, [exercise.rest, parseRestSeconds, exercise.id, timerStorageKey, exercise.name, playAlarm])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && endTime && isTimerRunning) {
        if (Date.now() >= endTime) {
          setIsTimerRunning(false)
          setEndTime(null)
          localStorage.removeItem(timerStorageKey())
          playAlarm(exercise.name)
        }
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    visibilityRef.current = handleVisibilityChange
    return () => document.removeEventListener('visibilitychange', visibilityRef.current)
  }, [endTime, isTimerRunning, exercise.name, timerStorageKey, exercise.id, playAlarm])

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        try { audioCtxRef.current.close() } catch {}
        audioCtxRef.current = null
      }
    }
  }, [])

  // Save PR to localStorage + Firestore
  function savePRValue() {
    setPr(draft)
    localStorage.setItem(prKey, draft)
    setEditing(false)
    prInputRef.current?.blur()
    window.scrollTo({ left: 0, behavior: 'smooth' })
    if (user) fsSavePR(user.uid, exercise.id, draft).catch(() => {})
  }

  const isOptional = exercise.failure.startsWith('OPTIONAL')

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const getRemainingSeconds = useCallback(() => {
    if (!endTime) return 0
    return Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
  }, [endTime])

  const startTimer = useCallback((duration = selectedDuration) => {
    // Notify parent so it can pause any other running timer (single active timer enforcement)
    try { onTimerStart?.(exercise.id) } catch {}
    // Mobile: resume AudioContext on user gesture (iOS requires this)
    if (audioCtxRef.current) {
      try { audioCtxRef.current.resume() } catch {}
    } else {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)()
    }
    const newEndTime = Date.now() + duration * 1000
    localStorage.setItem(timerStorageKey(), JSON.stringify({ endTime: newEndTime }))
    if (Notification.permission === 'default' && !notificationRequested) {
      setNotificationRequested(true)
      Notification.requestPermission()
    }
    setEndTime(newEndTime)
    setRemaining(duration)
    setIsTimerRunning(true)
  }, [selectedDuration, timerStorageKey, notificationRequested, exercise.id, onTimerStart])

  const pauseTimer = useCallback(() => {
    if (endTime) {
      const rem = Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
      setRemaining(rem)
      localStorage.setItem(timerStorageKey(), JSON.stringify({ endTime }))
    }
    setIsTimerRunning(false)
  }, [endTime, timerStorageKey])

  const resetTimer = useCallback(() => {
    const defaultSeconds = parseRestSeconds(exercise.rest)
    setIsTimerRunning(false)
    setEndTime(null)
    setSelectedDuration(defaultSeconds)
    setRemaining(defaultSeconds)
    localStorage.removeItem(timerStorageKey())
  }, [timerStorageKey, parseRestSeconds, exercise.rest])

  const selectDuration = useCallback((seconds) => {
    setIsTimerRunning(false)
    setSelectedDuration(seconds)
    setRemaining(seconds)
    setEndTime(null)
    localStorage.removeItem(timerStorageKey())
  }, [timerStorageKey])

  useEffect(() => {
    if (!isTimerRunning || !endTime) {
      clearInterval(timerRef.current)
      return
    }
    timerRef.current = setInterval(() => {
      const rem = getRemainingSeconds()
      setRemaining(rem)
      if (rem <= 0) {
        clearInterval(timerRef.current)
        setIsTimerRunning(false)
        setEndTime(null)
        setRemaining(0)
        localStorage.removeItem(timerStorageKey())
        playAlarm(exercise.name)
      }
    }, 100)
    return () => clearInterval(timerRef.current)
  }, [isTimerRunning, endTime, getRemainingSeconds, playAlarm, exercise.name, timerStorageKey])

  // Auto-pause this timer when another exercise's timer becomes the active one
  useEffect(() => {
    if (activeTimerExerciseId && activeTimerExerciseId !== exercise.id && isTimerRunning) {
      pauseTimer()
    }
  }, [activeTimerExerciseId, exercise.id, isTimerRunning, pauseTimer])

  // Write YYYY-MM-DD key to localStorage + Firestore
  const writeDateKey = useCallback((status) => {
    const lsKey = user ? `session_status_${user.uid}` : 'session_status_guest'
    const d = new Date()
    const dateStr = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`
    try {
      const stored = JSON.parse(localStorage.getItem(lsKey) || '{}')
      if (status === null) { delete stored[dateStr] } else { stored[dateStr] = status }
      localStorage.setItem(lsKey, JSON.stringify(stored))
    } catch {}
    if (user) {
      if (status === null) {
        deleteCalendarEntry(user.uid, dateStr).catch(() => {})
      } else {
        saveCalendarEntry(user.uid, dateStr, status).catch(() => {})
      }
    }
  }, [user])

  // Toggle set — persist to localStorage + Firestore, update calendar partial status
  const toggleSet = useCallback((setIndex) => {
    const newSets = [...completedSets]
    newSets[setIndex] = !newSets[setIndex]
    setCompletedSets(newSets)
    completedSetsRef.current = newSets
    try { localStorage.setItem(storageKey, JSON.stringify(newSets)) } catch {}
    if (user) saveActiveSets(user.uid, storageKey, newSets).catch(() => {})
    const anyChecked = newSets.some(Boolean)
    if (anyChecked) {
      setSessionStatus(prev => {
        if (prev[dayKey] === 'done') return prev
        return { ...prev, [dayKey]: 'partial' }
      })
      writeDateKey('partial')
    } else {
      setSessionStatus(prev => {
        if (prev[dayKey] === 'partial') {
          const next = { ...prev }
          delete next[dayKey]
          return next
        }
        return prev
      })
      writeDateKey(null)
    }
  }, [completedSets, dayKey, storageKey, setSessionStatus, writeDateKey, user])

  // Reset sets — clear localStorage + Firestore
  const resetSets = useCallback(() => {
    const fresh = new Array(exercise.sets || 1).fill(false)
    setCompletedSets(fresh)
    completedSetsRef.current = fresh
    try { localStorage.removeItem(storageKey) } catch {}
    if (user) clearActiveSets(user.uid, storageKey).catch(() => {})
  }, [exercise.sets, storageKey, user])

  useImperativeHandle(ref, () => ({
    pauseTimer,
    resetSets,
    getCompletedCount: () => completedSetsRef.current.filter(Boolean).length,
    getTotalSets: () => completedSetsRef.current.length,
  }), [pauseTimer, resetSets])

  return (
    <div className={`rounded-2xl bg-zinc-900 border border-zinc-800 p-4 ring-1 ${ac.ring}`}>
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <span className={`shrink-0 flex items-center justify-center h-8 w-8 rounded-full text-xs font-bold ${ac.badge}`}>
          {index + 1}
        </span>
        <h3 className="text-base font-bold leading-snug text-zinc-100">{exercise.name}</h3>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <Stat label="Sets × Reps" value={`${exercise.sets} × ${exercise.reps}`} />
        <Stat label="Rest" value={exercise.rest} />
        <Stat label="RIR" value={exercise.rir} />
        <div className="rounded-xl bg-zinc-800/60 px-3 py-2">
          <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-0.5">Failure</p>
          <span className={`inline-block text-[11px] font-semibold rounded-full px-2 py-0.5 ${isOptional ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'}`}>
            {exercise.failure}
          </span>
        </div>
      </div>

      {/* PR row */}
      <div className="flex items-center gap-2 rounded-xl bg-zinc-800/60 px-3 py-2 mb-3">
        <span className="text-[10px] uppercase tracking-widest text-zinc-500 shrink-0">Current PR</span>
        {editing ? (
          <>
            <input
              autoFocus
              ref={prInputRef}
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && savePRValue()}
              onBlur={() => window.scrollTo({ left: 0, behavior: 'smooth' })}
              className="flex-1 min-w-0 bg-zinc-700 rounded-lg px-2 py-1 text-base text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
            <button onClick={savePRValue} className="shrink-0 text-xs font-bold text-green-400 hover:text-green-300 px-1">✓</button>
            <button onClick={() => setEditing(false)} className="shrink-0 text-xs font-bold text-zinc-500 hover:text-zinc-300 px-1">✕</button>
          </>
        ) : (
          <>
            <span className="flex-1 text-sm font-semibold text-zinc-100">{pr}</span>
            <button
              onClick={() => { setDraft(pr); setEditing(true) }}
              className="shrink-0 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              ✏️ Edit
            </button>
          </>
        )}
      </div>

      {/* Muscles */}
      <p className="text-xs text-zinc-400 leading-relaxed">
        <span className="font-semibold text-zinc-300">Muscles: </span>{exercise.muscles}
      </p>

      <VideoSection defaultVideoFile={exercise.videoFile} />

      {exercise.videoSource && (
        <p className="text-[11px] text-zinc-500 mt-1.5">
          Form guide video credit:{' '}
          {exercise.videoSourceUrl ? (
            <a
              href={exercise.videoSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-400 hover:text-zinc-300 underline"
            >
              {exercise.videoSource}
            </a>
          ) : (
            <span className="text-zinc-400">{exercise.videoSource}</span>
          )}
        </p>
      )}

      {/* Set Tracker & Rest Timer Bar */}
      <div className="mt-4 pt-4 border-t border-zinc-800/80 flex flex-col gap-3">
        {/* Set Checkboxes */}
        <div className="flex items-center gap-2 flex-wrap">
          {completedSets.map((checked, i) => (
            <button
              key={i}
              onClick={() => toggleSet(i)}
              className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold transition-all duration-200 ${
                checked
                  ? 'bg-emerald-500 text-zinc-950 border-emerald-500'
                  : 'bg-zinc-900 border border-zinc-700 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              {checked ? '✓' : i + 1}
            </button>
          ))}
        </div>

        {/* Rest Timer Row */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Timer button */}
          <button
            onClick={() => {
              if (alarmPlaying) {
                stopAlarm()
              } else if (isTimerRunning) {
                pauseTimer()
              } else if (endTime) {
                const rem = Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
                startTimer(rem)
              } else {
                startTimer()
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${
              isTimerRunning
                ? 'bg-zinc-800 border border-orange-500/60 text-orange-400 animate-pulse'
                : 'bg-zinc-900 border border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100'
            }`}
          >
            <span className="text-xs">{isTimerRunning ? '⏸' : '⏱'}</span>
            <span className={`font-mono ${alarmPlaying ? 'text-orange-400' : !endTime ? 'text-zinc-400' : 'text-zinc-100'}`}>
              {alarmPlaying ? '0:00' : endTime ? formatTime(remaining) : formatTime(selectedDuration)}
            </span>
          </button>

          {/* Duration presets */}
          <div className="flex items-center gap-1">
            {[60, 90, 120, 180].map(seconds => (
              <button
                key={seconds}
                onClick={() => selectDuration(seconds)}
                className={`w-9 h-9 rounded text-[10px] font-bold transition-all ${
                  selectedDuration === seconds
                    ? 'bg-orange-500 text-white border-orange-500'
                    : 'bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200'
                }`}
              >
                {seconds === 60 ? '1m' : seconds === 90 ? '1:30' : seconds === 120 ? '2m' : '3m'}
              </button>
            ))}
          </div>

          {/* Reset timer */}
          <button
            onClick={resetTimer}
            className="w-9 h-9 rounded bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200 flex items-center justify-center text-base"
          >
            ⟳
          </button>
        </div>
      </div>
    </div>
  )
}
)

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-zinc-800/60 px-3 py-2">
      <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-0.5">{label}</p>
      <p className="text-sm font-semibold text-zinc-100">{value}</p>
    </div>
  )
}
