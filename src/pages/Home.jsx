import { Link } from 'react-router-dom'
import { SCHEDULE } from '../data/workouts'
import DayCard from '../components/DayCard'
import { useAuth } from '../context/AuthContext'
import { useState, useEffect } from 'react'
import { useSessionStatus, DAY_KEY_MAP } from '../App'

const GOAL_LABELS = {
  lean_bulk: 'Lean Bulk',
  fat_loss: 'Fat Loss',
  recomposition: 'Body Recomp',
  strength: 'Strength',
  general: 'General Fitness',
}

const DAY_SHORT = {
  Monday: 'M',
  Tuesday: 'T',
  Wednesday: 'W',
  Thursday: 'TH',
  Friday: 'F',
  Saturday: 'S',
  Sunday: 'S',
}

// Order for DayCard list: Monday-Saturday first, then Sunday (Rest Day) last
const EXERCISE_DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const scheduleByDay = Object.fromEntries(SCHEDULE.map(item => [item.day, item]))

export default function Home() {
  const { user, logout } = useAuth()
  const { sessionStatus } = useSessionStatus()
  const profile = user?.profile || {}
  const displayName = profile.username ? `@${profile.username}` : (user?.displayName || user?.email)
  const [weekStart, setWeekStart] = useState(() => {
    try {
      return localStorage.getItem('week_start') || getWeekStart(new Date())
    } catch {
      return getWeekStart(new Date())
    }
  })
  const [currentTime, setCurrentTime] = useState(new Date())

  // Weekly reset: clear session status when a new week starts (after Sunday)
  useEffect(() => {
    const now = new Date()
    const currentWeekStart = getWeekStart(now)
    if (weekStart !== currentWeekStart) {
      setWeekStart(currentWeekStart)
      localStorage.setItem('week_start', currentWeekStart)
    }
  }, [weekStart])

  // Live clock for header widget
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const getStatus = (dayName) => {
    const key = DAY_KEY_MAP[dayName]
    return sessionStatus[key]
  }

  // Today's weekday name, used to highlight the current day in the week strip
  const todayDayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][
    new Date().getDay()
  ]

  return (
    <div className="min-h-screen px-4 py-8 max-w-lg mx-auto">
      {/* Header row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <img
            src="/my logo/Moonster Gym.png"
            alt="Gym Logo"
            className="h-14 w-14 object-cover rounded-lg"
          />
          <div>
            <p className="text-xs font-bold tracking-[0.2em] uppercase text-zinc-500 mb-1">Your Program</p>
            <h1 className="text-3xl font-black tracking-tight text-zinc-100">Weekly Schedule</h1>
          </div>
        </div>
        <Link to="/calendar" className="inline-block h-10 px-4 py-2 bg-zinc-900 border border-zinc-800 hover:border-orange-500/60 hover:bg-zinc-800 rounded-xl flex items-center justify-center gap-1 cursor-pointer transition-colors">
          <div className="text-center">
            <p className="font-mono font-bold text-zinc-100 text-sm">{currentTime.getHours().toString().padStart(2, '0')}:{currentTime.getMinutes().toString().padStart(2, '0')}</p>
            <p className="text-[10px] text-zinc-400">{currentTime.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
          </div>
        </Link>
      </div>

      {/* Profile badge (clickable -> My Profile) */}
      <Link to="/profile" className="block" aria-label="Open My Profile">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-3 mb-6 flex items-center gap-4 cursor-pointer hover:bg-zinc-800 transition-colors group">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt="Profile"
              className="h-11 w-11 rounded-full object-cover shrink-0 group-hover:scale-105 transition-transform border-2 border-zinc-800"
            />
          ) : (
            <div className="h-11 w-11 rounded-full bg-orange-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <span className="text-white font-bold text-lg">
                {(profile.fullName || user?.displayName || 'U')[0].toUpperCase()}
              </span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-zinc-100 font-bold text-sm truncate">{displayName}</p>
            {profile.fullName && profile.username && (
              <p className="text-zinc-500 text-xs truncate">{profile.fullName}</p>
            )}
          </div>
          <div className="flex gap-3 shrink-0">
            {profile.weight && (
              <div className="text-center">
                <p className="text-orange-400 font-bold text-sm">{profile.weight}{profile.weightUnit}</p>
                <p className="text-zinc-600 text-xs">Weight</p>
              </div>
            )}
            {profile.bodyGoal && (
              <div className="text-center">
                <p className="text-orange-400 font-bold text-sm leading-tight">{GOAL_LABELS[profile.bodyGoal] || profile.bodyGoal}</p>
                <p className="text-zinc-600 text-xs">Goal</p>
              </div>
            )}
          </div>
          <div className="flex flex-col items-end shrink-0 gap-1">
            <span className="text-xs font-semibold text-zinc-200 group-hover:text-orange-400 transition-colors">My Profile</span>
            <svg className="w-4 h-4 text-zinc-500 group-hover:text-orange-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
        </div>
        </div>
      </Link>

      {/* Week / Days Tracker */}
      <div className="mb-6">
        <p className="text-[10px] font-bold tracking-widest uppercase text-zinc-500 mb-3">Week</p>
        <div className="flex items-center justify-between border border-zinc-800 rounded-xl overflow-hidden">
          {SCHEDULE.map(item => {
            const status = getStatus(item.day)
            const short = DAY_SHORT[item.day] || item.shortDay.charAt(0)
            const isRest = item.isRest
            const isToday = item.day === todayDayName
            return (
              <div
                key={item.day}
                className={`flex-1 h-10 flex items-center justify-center text-[10px] font-bold transition-colors ${
                  status === 'done'
                    ? 'border-2 border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.75)] text-emerald-300 bg-transparent'
                    : status === 'partial'
                    ? 'border-2 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.75)] text-amber-300 bg-transparent'
                    : status === 'missed'
                    ? 'border-2 border-red-500 shadow-[0_0_12px_rgba(239,68,68,0.75)] text-red-400 bg-transparent'
                    : isToday
                    ? 'border border-zinc-800 text-orange-400 font-bold'
                    : isRest
                    ? 'border-r border-zinc-800 last:border-r-0 bg-zinc-900/50 text-zinc-500'
                    : 'border-r border-zinc-800 last:border-r-0 bg-zinc-900/50 text-zinc-400'
                } ${isToday ? 'border-t-2 border-t-orange-500' : ''}${isToday && !status ? ' shadow-[inset_0_8px_12px_-6px_rgba(249,115,22,0.35)]' : ''}`}
              >
                {short}
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {EXERCISE_DAY_ORDER.map(dayName => {
          const item = scheduleByDay[dayName]
          const status = getStatus(dayName)
          return <DayCard key={item.day} {...item} status={status} />
        })}
      </div>

      {/* Educational / Attribution Footer */}
      <p className="mt-8 pt-6 border-t border-zinc-800 text-[10px] text-zinc-600 text-center leading-relaxed">
        Exercise demonstration videos belong to their respective owners and are
        shared strictly for personal fitness and educational guidance.
      </p>
    </div>
  )
}

function getWeekStart(date) {
  const d = new Date(date)
  const day = d.getDay() // 0 = Sun
  const diff = d.getDate() - day
  const weekStart = new Date(d.setDate(diff))
  weekStart.setHours(0, 0, 0, 0)
  return weekStart.toISOString()
}
