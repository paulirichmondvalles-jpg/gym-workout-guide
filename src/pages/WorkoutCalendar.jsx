import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Footer from '../components/Footer'
import { useAuth } from '../context/AuthContext'
import { SCHEDULE } from '../data/workouts'
import { useSessionStatus } from '../App'

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December']
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function WorkoutCalendar() {
  const { user } = useAuth()
  const { sessionStatus } = useSessionStatus()
  const [viewDate, setViewDate] = useState(new Date())

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const today = new Date()
  const todayStr = `${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`

  const calendarDays = []
  for (let i = 0; i < firstDay; i++) calendarDays.push(null)
  for (let d = 1; d <= daysInMonth; d++) calendarDays.push(d)

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1))
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1))

  const getScheduleForDate = (dateStr) => {
    const date = new Date(dateStr + 'T00:00:00')
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    return SCHEDULE.find(item => item.day === dayNames[date.getDay()])
  }

  const getStatus = (dateStr) => {
    if (dateStr > todayStr) return null
    const v = sessionStatus[dateStr]
    return (v && v !== null) ? v : null
  }

  const completedCount = calendarDays
    .filter(d => d !== null)
    .reduce((count, d) => {
      const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`
      return count + (getStatus(dateStr) === 'done' ? 1 : 0)
    }, 0)

  const currentStreak = () => {
    let streak = 0
    let checkDate = new Date()
    while (true) {
      const ds = `${checkDate.getFullYear()}-${(checkDate.getMonth() + 1).toString().padStart(2, '0')}-${checkDate.getDate().toString().padStart(2, '0')}`
      const v = sessionStatus[ds]
      if (v && v !== null && v === 'done') {
        streak++
        checkDate.setDate(checkDate.getDate() - 1)
      } else {
        break
      }
    }
    return streak
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <header className="sticky top-0 z-20 bg-zinc-950/90 backdrop-blur border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center justify-between">
        </div>
      </header>

      <div className="px-4 py-6 max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-4">
          <button onClick={prevMonth} className="h-9 w-9 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-300 flex items-center justify-center hover:bg-zinc-800 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <Link to="/" className="flex items-center gap-2">
            <button type="button" className="flex items-center gap-2 h-10 px-3 bg-zinc-900 border border-zinc-700 rounded-xl text-sm font-semibold text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
              </svg>
              Back to Schedule
            </button>
          </Link>
          <div className="flex flex-col items-center">
            <p className="font-bold text-zinc-100 text-sm">{MONTH_NAMES[month]}</p>
            <p className="text-[10px] text-zinc-500">{year}</p>
          </div>
          <button onClick={nextMonth} className="h-9 w-9 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-300 flex items-center justify-center hover:bg-zinc-800 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 mb-6">
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-[10px] font-bold tracking-widest text-zinc-500 uppercase mb-1">Completed This Month</p>
              <p className="text-2xl font-bold text-emerald-400">{completedCount}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-widest text-zinc-500 uppercase mb-1">Current Streak</p>
              <p className="text-2xl font-bold text-orange-400">{currentStreak()} days</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-center gap-2 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> All Sets Done
            </span>
            <span className="flex items-center gap-1 text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-yellow-500" /> Partial
            </span>
            <span className="flex items-center gap-1 text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-red-500" /> Missed
            </span>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="grid grid-cols-7">
            {DAY_LABELS.map(label => (
              <div key={label} className="py-2 text-[10px] font-bold text-zinc-500 text-center border-b border-zinc-800">
                {label}
              </div>
            ))}
            {calendarDays.map((day, idx) => {
              if (day === null) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="aspect-square border-b border-zinc-800 border-r border-zinc-800 last:border-r-0 flex flex-col items-center justify-center p-1"
                  />
                )
              }

              const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
              const status = getStatus(dateStr)
              const schedule = getScheduleForDate(dateStr)
              const isToday = dateStr === todayStr

              return (
                <div
                  key={day}
                  className="aspect-square border-b border-zinc-800 border-r border-zinc-800 last:border-r-0 flex flex-col items-center justify-center p-1"
                >
                  <button
                    disabled
                    className={`w-full h-full flex flex-col items-center justify-center gap-1 rounded-lg transition-colors ${(() => {
                      if (status === 'done') return isToday ? 'bg-emerald-500 text-zinc-950 font-bold border-t-2 border-t-orange-500' : 'bg-emerald-500 text-zinc-950 font-bold shadow-[0_0_0_2px_rgba(16,185,129,0.4)]'
                      if (status === 'partial') return isToday ? 'bg-orange-500/30 text-orange-400 font-bold border-t-2 border-t-orange-500' : 'bg-orange-500/30 text-orange-400 font-bold'
                      if (status === 'missed') return isToday ? 'bg-red-500/20 text-red-400 font-bold border-t-2 border-t-orange-500' : 'bg-red-500/20 text-red-400 font-bold'
                      if (isToday) return `bg-zinc-800 text-zinc-100 font-bold border-t-2 border-t-orange-500 shadow-[inset_0_8px_12px_-6px_rgba(249,115,22,0.35)]`
                      return schedule ? 'bg-zinc-800 text-zinc-400' : 'bg-transparent text-zinc-500'
                    })()}`}
                  >
                    <span className="text-[11px] text-white">{day}</span>
                    {status === 'done' && <span className="w-1.5 h-1.5 rounded-full bg-zinc-950" />}
                    {status === 'partial' && <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />}
                    {status === 'missed' && <span className="w-1.5 h-1.5 rounded-full bg-red-400" />}
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        <p className="mt-4 text-[10px] text-zinc-500 text-center">
          Calendar is read-only. Use the Workout Session page to mark days Done / Partial / Missed.
        </p>
        <Footer />
      </div>
    </div>
  )
}