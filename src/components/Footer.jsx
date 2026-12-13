import { useState } from 'react'

const MODALS = {
  fitness: {
    title: 'Fitness & Medical Disclaimer',
    body: 'Workout routines and guides on Moonster Gym are for general fitness and educational purposes only. They are not a substitute for professional medical advice, diagnosis, or treatment. Consult a qualified physician or healthcare provider before starting any new exercise program, especially if you have any pre-existing medical conditions or injuries.',
  },
  privacy: {
    title: 'Privacy Policy',
    body: 'User profile metrics, personal records (PRs), and workout progress data are stored securely via Firebase for your personal tracking only. This data is never sold, shared, or disclosed to third parties. You may delete your account and associated data at any time.',
  },
  terms: {
    title: 'Terms of Use',
    body: 'Moonster Gym is intended for personal, non-commercial fitness tracking use only. Third-party exercise demonstration media (videos, images) remains the intellectual property of their respective original creators and is embedded strictly for personal fitness and educational guidance.',
  },
}

export default function Footer() {
  const [open, setOpen] = useState(null)
  const modal = open ? MODALS[open] : null

  return (
    <>
      <footer className="px-4 pb-8 pt-6 border-t border-zinc-800/80 text-center space-y-2">
        <p className="text-[11px] text-zinc-500 leading-relaxed">
          Exercise demonstration videos belong to their respective owners and are shared strictly for personal fitness and educational guidance.
        </p>
        <p className="text-[11px] text-zinc-600">
          &copy; 2026 Moonster Gym &mdash; Built &amp; designed by{' '}
          <span className="text-zinc-300 font-medium">Richmond</span>
        </p>
        <div className="flex items-center justify-center gap-3 pt-1">
          {[['fitness', 'Fitness Disclaimer'], ['privacy', 'Privacy Policy'], ['terms', 'Terms of Use']].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setOpen(key)}
              className="text-[10px] text-zinc-600 hover:text-zinc-400 underline underline-offset-2 transition-colors"
            >
              {label}
            </button>
          ))}
        </div>
      </footer>

      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm px-4 pb-4 sm:pb-0"
          onClick={() => setOpen(null)}
        >
          <div
            className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-2xl p-6 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <h2 className="text-sm font-bold text-zinc-100 leading-snug pr-4">{modal.title}</h2>
              <button
                onClick={() => setOpen(null)}
                className="shrink-0 w-7 h-7 flex items-center justify-center rounded-full bg-zinc-800 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700 transition-colors text-xs"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">{modal.body}</p>
            <button
              onClick={() => setOpen(null)}
              className="mt-5 w-full h-10 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-300 text-sm font-semibold hover:bg-zinc-700 transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  )
}
