import { useState, useEffect, useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import Footer from '../components/Footer'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const GOALS = [
  { value: 'lean_bulk', label: 'Lean Bulk', sub: 'Muscle Gain' },
  { value: 'fat_loss', label: 'Fat Loss', sub: 'Cutting' },
  { value: 'recomposition', label: 'Body Recomposition', sub: 'Maintain weight' },
  { value: 'strength', label: 'Strength & Performance', sub: 'Get stronger' },
  { value: 'general', label: 'General Fitness', sub: 'Stay active' },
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

const GOAL_LABELS = {
  lean_bulk: 'Lean Bulk',
  fat_loss: 'Fat Loss',
  recomposition: 'Body Recomposition',
  strength: 'Strength & Performance',
  general: 'General Fitness',
}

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

function ChevronRight() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
    </svg>
  )
}

function ChevronLeft() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
    </svg>
  )
}

export default function MyProfile() {
  const { user, updateProfile, uploadProfilePhoto, logout } = useAuth()
  const { show } = useToast()
  const EMPTY_PROFILE = {
    username: '',
    fullName: '',
    gender: '',
    age: '',
    weight: '',
    weightUnit: 'kg',
    height: '',
    heightUnit: 'cm',
    bodyGoal: '',
    experienceLevel: '',
  }

  const [isEditing, setIsEditing] = useState(false)
  const [form, setForm] = useState({ ...EMPTY_PROFILE })
  const [original, setOriginal] = useState({ ...EMPTY_PROFILE })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [photoPreview, setPhotoPreview] = useState(null)
  const photoInputRef = useRef(null)

  useEffect(() => {
    const profile = user?.profile || {}
    const initial = {
      username: profile.username || '',
      fullName: profile.fullName || user?.displayName || '',
      gender: profile.gender || '',
      age: profile.age != null ? String(profile.age) : '',
      weight: profile.weight != null ? String(profile.weight) : '',
      weightUnit: profile.weightUnit || 'kg',
      height: profile.height != null ? String(profile.height) : '',
      heightUnit: profile.heightUnit || 'cm',
      bodyGoal: profile.bodyGoal || '',
      experienceLevel: profile.experienceLevel || '',
    }
    setForm(initial)
    setOriginal(initial)
    setPhotoPreview(user?.photoURL || null)
  }, [user])

  const set = useCallback((field, value) => setForm(prev => ({ ...prev, [field]: value })), [])

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.')
      return
    }
    const url = URL.createObjectURL(file)
    setPhotoPreview(url)
    setForm(prev => ({ ...prev, photoFile: file }))
  }

  async function handleUploadPhoto() {
    const file = document.getElementById('profile-photo-input')?.files?.[0]
    if (!file) return
    setUploadingPhoto(true)
    setError('')
    try {
      await uploadProfilePhoto(file)
      setPhotoPreview(null)
      show('Profile picture updated!')
    } catch (err) {
      setError(err.message || 'Failed to upload profile picture.')
    } finally {
      setUploadingPhoto(false)
    }
  }

  async function handleSave(e) {
    e.preventDefault()
    setError('')

    if (!form.username.trim()) return setError('Username is required.')
    if (!form.fullName.trim()) return setError('Full name is required.')
    if (!form.weight) return setError('Current weight is required.')
    if (!form.height) return setError('Height is required.')

    setSaving(true)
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
      setIsEditing(false)
      show('Profile updated!')
    } catch (err) {
      setError(err.message || 'Failed to save profile.')
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    setForm({ ...original })
    setError('')
    setIsEditing(false)
  }

  const displayValue = (value, emptyLabel = 'Not set') => {
    if (value === null || value === undefined || value === '') return <span className="text-zinc-500">{emptyLabel}</span>
    return <span className="text-zinc-100 font-semibold">{String(value)}</span>
  }

  return (
    <div className="min-h-screen bg-zinc-950 pt-4 pb-10 overflow-x-hidden">
      {/* Sticky top navigation header */}
      <header className="sticky top-0 z-20 relative px-4 py-4 bg-[#09090B]/95 backdrop-blur border-b border-zinc-800">
        <div className="flex justify-center h-12 px-4">
          <Link to="/" className="flex items-center gap-2">
            <button
              type="button"
              className="flex items-center gap-2 h-11 px-3 bg-zinc-900 border border-zinc-700 rounded-xl text-sm font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 transition-colors"
            >
              <ChevronLeft /> Back to Schedule
            </button>
          </Link>
        </div>
      </header>

      <div className="max-w-md mx-auto w-full overflow-x-hidden">
        {/* Profile card */}
        <section className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl mb-4">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-zinc-100">Profile Overview</h2>
            {!isEditing && (
              <button
                type="button"
                onClick={() => {
                  setOriginal(form)
                  setIsEditing(true)
                }}
                className="flex items-center gap-2 h-11 px-3 bg-orange-500 text-white rounded-xl text-sm font-bold hover:bg-orange-400 transition-colors"
              >
                Edit Profile <ChevronRight />
              </button>
            )}
          </div>

          {/* Profile picture preview (view mode) */}
          {!isEditing && (
            <div className="flex items-center gap-4 mb-6 pt-4 border-t border-zinc-800">
              <div className="relative">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Profile"
                    className="h-16 w-16 rounded-full object-cover border-2 border-zinc-700"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-full bg-zinc-800 flex items-center justify-center border-2 border-zinc-700">
                    <span className="text-zinc-400 font-semibold text-lg">
                      {(user?.displayName || user?.email || 'U')[0].toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex-1">
                <p className="text-base text-zinc-300 font-semibold">{user?.displayName || user?.email}</p>
                <p className="text-xs text-zinc-500">Tap Edit Profile to change your picture</p>
              </div>
            </div>
          )}

          {/* Account email (read-only) */}
          <div className="border-b border-zinc-800/80 pb-4 last:border-b-0">
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Account Email</label>
            <p className="text-base text-zinc-300 font-mono">{user?.email}</p>
          </div>

          {isEditing ? (
            <form onSubmit={handleSave} className="mt-6 space-y-5">
              {/* Profile picture upload section */}
              <div className="bg-zinc-950/50 border border-zinc-800 rounded-xl p-4 mb-5">
                <div className="flex items-center gap-4 mb-3">
                  <div className="relative">
                    {photoPreview ? (
                      <img
                        src={photoPreview}
                        alt="Preview"
                        className="h-14 w-14 rounded-full object-cover border-2 border-zinc-700"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-full bg-zinc-800 flex items-center justify-center border-2 border-zinc-700">
                        <span className="text-zinc-400 font-semibold text-lg">
                          {(user?.displayName || user?.email || 'U')[0].toUpperCase()}
                        </span>
                      </div>
                    )}
                    <label
                      htmlFor="profile-photo-input"
                      className="absolute right-0 bottom-0 flex items-center justify-center h-6 w-6 rounded-full bg-orange-500 text-white text-xs cursor-pointer hover:bg-orange-400 transition-colors"
                    >
                      📷
                    </label>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-zinc-100">Profile Picture</p>
                    <p className="text-xs text-zinc-500">Upload a new photo (JPG, PNG, max 2MB)</p>
                  </div>
                </div>
                <input
                  ref={photoInputRef}
                  id="profile-photo-input"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault()
                    if (!photoPreview) {
                      photoInputRef.current?.click()
                    } else {
                      handleUploadPhoto()
                    }
                  }}
                  disabled={uploadingPhoto}
                  className="w-full h-10 rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-300 text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {uploadingPhoto ? 'Uploading...' : 'Upload Profile Picture'}
                </button>
                {error && (
                  <div className="mt-2 rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-sm text-red-400">
                    {error}
                  </div>
                )}
              </div>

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

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Gender</label>
                <PillGroup options={GENDERS} value={form.gender} onChange={v => set('gender', v)} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Age <span className="normal-case text-zinc-600 font-normal">(optional)</span></label>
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

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Current Weight *</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={form.weight}
                    onChange={e => set('weight', e.target.value)}
                    placeholder={form.weightUnit === 'kg' ? '75' : '165'}
                    min="1"
                    step="any"
                    className="flex-1 h-12 bg-zinc-950 border border-zinc-700 rounded-xl px-4 text-zinc-100 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                  />
                  <UnitToggle unit={form.weightUnit} options={['kg', 'lbs']} onChange={v => set('weightUnit', v)} />
                </div>
              </div>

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

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">Primary Goal *</label>
                <div className="grid grid-cols-2 gap-3">
                  {GOALS.map(goal => (
                    <button
                      key={goal.value}
                      type="button"
                      onClick={() => set('bodyGoal', goal.value)}
                      className={`h-20 rounded-xl border p-3 text-left transition-colors ${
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

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Experience Level <span className="normal-case text-zinc-600 font-normal">(optional)</span></label>
                <PillGroup options={LEVELS} value={form.experienceLevel} onChange={v => set('experienceLevel', v)} />
              </div>

              {error && (
                <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
                  {error}
                </div>
              )}

              <div className="mt-2 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className="h-12 rounded-xl border border-zinc-700 bg-zinc-900 text-zinc-300 font-semibold hover:bg-zinc-800 hover:text-zinc-100 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-12 rounded-xl bg-orange-500 text-white font-semibold hover:bg-orange-400 disabled:opacity-50 transition-colors"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-0">
              <div className="border-b border-zinc-800 pb-4 last:border-b-0">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Username</label>
                <p className="flex items-baseline gap-1.5">
                  <span className="text-orange-400 font-bold text-base">@{form.username || '—'}</span>
                  {form.username === '' && <span className="text-zinc-500 text-base">Not set</span>}
                </p>
              </div>

              <div className="border-b border-zinc-800 pb-4 last:border-b-0">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Full Name</label>
                <p>{displayValue(form.fullName)}</p>
              </div>

              <div className="border-b border-zinc-800 pb-4 last:border-b-0">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Gender</label>
                <p>
                  {form.gender ? (
                    <span className="text-zinc-100 font-semibold capitalize">{form.gender.replace('_', ' ')}</span>
                  ) : (
                    <span className="text-zinc-500">Not set</span>
                  )}
                </p>
              </div>
              <div className="border-b border-zinc-800 pb-4 last:border-b-0">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Age</label>
                <p>{displayValue(form.age, 'Not set')}</p>
              </div>

              <div className="border-b border-zinc-800 pb-4 last:border-b-0">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Current Weight</label>
                <p className="flex items-baseline gap-1.5">
                  {form.weight ? (
                    <>
                      <span className="text-orange-400 font-bold text-base">{form.weight}</span>
                      <span className="text-zinc-400 text-xs">{form.weightUnit === 'kg' ? 'kg' : 'lbs'}</span>
                    </>
                  ) : (
                    <span className="text-zinc-500 text-base">Not set</span>
                  )}
                </p>
              </div>

              <div className="border-b border-zinc-800 pb-4 last:border-b-0">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Height</label>
                <p className="flex items-baseline gap-1.5">
                  {form.height ? (
                    <>
                      <span className="text-orange-400 font-bold text-base">{form.height}</span>
                      <span className="text-zinc-400 text-xs">{form.heightUnit === 'cm' ? 'cm' : 'ft'}</span>
                    </>
                  ) : (
                    <span className="text-zinc-500 text-base">Not set</span>
                  )}
                </p>
              </div>

              <div className="border-b border-zinc-800 pb-4 last:border-b-0">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Primary Goal</label>
                <p>
                  {form.bodyGoal ? (
                    <span className="text-zinc-100 font-semibold">{GOAL_LABELS[form.bodyGoal] || form.bodyGoal}</span>
                  ) : (
                    <span className="text-zinc-500">Not set</span>
                  )}
                </p>
              </div>

              <div className="border-b-0 pb-4">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Experience Level</label>
                <p>
                  {form.experienceLevel ? (
                    <span className="text-zinc-100 font-semibold capitalize">{form.experienceLevel}</span>
                  ) : (
                    <span className="text-zinc-500">Not set</span>
                  )}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Full-width Log Out button for easy mobile access */}
        <button
          type="button"
          onClick={logout}
          className="w-full h-12 bg-red-600 border border-red-500/40 text-red-400 font-bold rounded-xl hover:bg-red-500 hover:text-white transition-colors"
        >
          Log Out
        </button>
        <Footer />
      </div>
    </div>
  )
}