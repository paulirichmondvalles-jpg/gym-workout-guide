import { useNavigate } from 'react-router-dom'
import { WORKOUTS, ACCENT } from '../data/workouts'

export default function DayCard({ day, shortDay, type, isRest, status }) {
  const navigate = useNavigate()

  if (isRest) {
    return (
      <div className="w-full flex items-center gap-4 rounded-2xl bg-zinc-900 border border-zinc-800 px-5 py-4 opacity-60 ring-1 ring-zinc-700/50 mb-4">
        <div className="flex flex-col items-center w-10 shrink-0">
          <span className="text-[10px] font-bold tracking-widest text-zinc-500">{shortDay}</span>
          <span className="text-2xl">😴</span>
        </div>
        <div>
          <p className="text-base font-bold text-zinc-400">Rest Day</p>
          <p className="text-xs text-zinc-500 mt-0.5">Recovery & growth</p>
        </div>
      </div>
    )
  }

  const workout = WORKOUTS[type]
  const ac = ACCENT[workout.accentColor]

  const statusBadge = status === 'done'
    ? 'bg-emerald-500 text-zinc-950'
    : status === 'partial'
    ? 'bg-orange-500/30 text-orange-400'
    : status === 'missed'
    ? 'bg-red-500/20 text-red-400'
    : 'bg-zinc-900 text-zinc-400'

  return (
    <button
      onClick={() => navigate(`/workout/${type}/${day.toLowerCase()}`)}
      className={`w-full flex items-center gap-4 rounded-2xl bg-zinc-900 border border-zinc-800 px-5 py-4 active:scale-[0.98] transition-transform ring-1 ${ac.ring} text-left`}
    >
      <div className="flex flex-col items-center w-10 shrink-0">
        <span className="text-[10px] font-bold tracking-widest text-zinc-500">{shortDay}</span>
        <span className={`mt-1 h-2 w-2 rounded-full ${ac.dot}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-base font-bold ${ac.title}`}>{workout.label}</p>
        <p className="text-xs text-zinc-400 mt-0.5 truncate">{workout.subtitle}</p>
      </div>
      <span className={`text-xs font-bold rounded-full px-2 py-0.5 shrink-0 ${statusBadge}`}>
        {status === 'done' ? '✓ Done' : status === 'partial' ? '⚠ Partial' : status === 'missed' ? '✗ Missed' : '—'}
      </span>
    </button>
  )
}
