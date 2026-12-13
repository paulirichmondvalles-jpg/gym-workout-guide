import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const GOALS = [
  { value: 'lean_bulk', label: 'Lean Bulk', sub: 'Muscle Gain' },
  { value: 'fat_loss', label: 'Fat Loss', sub: 'Cutting' },
  { value: 'recomposition', label: 'Body Recomp', sub: 'Recomposition' },
  { value: 'strength', label: 'Strength', sub: '& Performance' },
  { value: 'general', label: 'General', sub: 'Fitness' },
]

const GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
]

const LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
]

function PillGroup({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`h-11 px-4 rounded-xl text-sm font-semibold border transition-colors ${
            value === opt.value
              ? 'bg-orange-500 border-orange-500 text-white'
              : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-zinc-500'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

function UnitToggle({ unit, options, onChange }) {
  return (
    <div className="flex rounded-lg overflow-hidden border border-zinc-700 shrink-0">
      {options.map(opt => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={`h-12 px-3 text-sm font-bold transition-colors ${
            unit === opt ? 'bg-orange-500 text-white' : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  )
}

export default function ProfileSetup() {
  const { user, updateProfile } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    username: '',
    fullName: user?.displayName || '',
    gender: '',
    age: '',
    weight: '',
    weightUnit: 'kg',
    height: '',
    heightUnit: 'cm',
    bodyGoal: '',
    experienceLevel: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function set(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!form.username.trim()) return setError('Username is required.')
    if (!form.fullName.trim()) return setError('Full name is required.')
    if (!form.weight) return setError('Current weight is required.')
    if (!form.height) return setError('Height is required.')
    if (!form.bodyGoal) return setError('Please select a primary goal.')

    setLoading(true)
    try {
      await updateProfile(user.uid, {
        username: form.username.trim().replace(/^@/, ''),
        fullName: form.fullName.trim(),
        gender: form.gender,
        age: form.age ? Number(form.age) : null,
        weight: Number(form.weight),
        weightUnit: form.weightUnit,
        height: Number(form.height),
        heightUnit: form.heightUnit,
        bodyGoal: form.bodyGoal,
        experienceLevel: form.experienceLevel,
      })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Failed to save profile.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-8">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-orange-500 mb-4">
            <span className="text-white font-bold text-xl">G</span>
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">Set Up Your Fitness Profile</h1>
          <p className="text-zinc-400 mt-2 text-sm">Personalize your training journey</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl space-y-6">

          {/* Username */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Username *</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 font-semibold">@</span>
              <input
                type="text"
                value={form.username}
                onChange={e => set('username', e.target.value)}
                placeholder="username"
                className="w-full h-12 bg-zinc-950 border border-zinc-700 rounded-xl pl-8 pr-4 text-zinc-100 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              />
            </div>
          </div>

          {/* Full Name */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Full Name *</label>
            <input
              type="text"
              value={form.fullName}
              onChange={e => set('fullName', e.target.value)}
              placeholder="John Doe"
              className="w-full h-12 bg-zinc-950 border border-zinc-700 rounded-xl px-4 text-zinc-100 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
          </div>

          {/* Gender */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Gender</label>
            <PillGroup options={GENDERS} value={form.gender} onChange={v => set('gender', v)} />
          </div>

          {/* Age */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Age <span className="normal-case text-zinc-600">(optional)</span></label>
            <input
              type="number"
              value={form.age}
              onChange={e => set('age', e.target.value)}
              placeholder="25"
              min="10"
              max="100"
              className="w-full h-12 bg-zinc-950 border border-zinc-700 rounded-xl px-4 text-zinc-100 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
          </div>

          {/* Weight */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Current Weight *</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={form.weight}
                onChange={e => set('weight', e.target.value)}
                placeholder={form.weightUnit === 'kg' ? '75' : '165'}
                min="1"
                className="flex-1 h-12 bg-zinc-950 border border-zinc-700 rounded-xl px-4 text-zinc-100 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              />
              <UnitToggle unit={form.weightUnit} options={['kg', 'lbs']} onChange={v => set('weightUnit', v)} />
            </div>
          </div>

          {/* Height */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Height *</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={form.height}
                onChange={e => set('height', e.target.value)}
                placeholder={form.heightUnit === 'cm' ? '175' : '5.9'}
                min="1"
                step={form.heightUnit === 'ft' ? '0.1' : '1'}
                className="flex-1 h-12 bg-zinc-950 border border-zinc-700 rounded-xl px-4 text-zinc-100 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              />
              <UnitToggle unit={form.heightUnit} options={['cm', 'ft']} onChange={v => set('heightUnit', v)} />
            </div>
          </div>

          {/* Body Goal */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">Primary Goal *</label>
            <div className="grid grid-cols-2 gap-2">
              {GOALS.map(goal => (
                <button
                  key={goal.value}
                  type="button"
                  onClick={() => set('bodyGoal', goal.value)}
                  className={`h-16 rounded-xl border text-left px-4 transition-colors ${
                    form.bodyGoal === goal.value
                      ? 'bg-orange-500/15 border-orange-500 text-orange-400'
                      : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                  }`}
                >
                  <div className="font-bold text-sm">{goal.label}</div>
                  <div className="text-xs opacity-70">{goal.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Experience Level */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Experience Level <span className="normal-case text-zinc-600">(optional)</span></label>
            <PillGroup options={LEVELS} value={form.experienceLevel} onChange={v => set('experienceLevel', v)} />
          </div>

          {error && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-orange-500 hover:bg-orange-400 active:bg-orange-600 disabled:opacity-50 rounded-xl font-bold text-white transition-colors text-base"
          >
            {loading ? 'Saving...' : 'Save & Start Training'}
          </button>
        </form>
      </div>
    </div>
  )
}
