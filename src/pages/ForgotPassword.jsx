import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { auth } from '../firebase/config'
import { sendPasswordResetEmail, verifyPasswordResetCode, confirmPasswordReset } from 'firebase/auth'

export default function ForgotPassword() {
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) navigate('/')

  async function handleSendCode(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!email) {
      setError('Please enter your email')
      return
    }
    setLoading(true)
    try {
      await sendPasswordResetEmail(auth, email)
      setSuccess('Reset code sent to your email. Check your inbox.')
      setStep(2)
    } catch (err) {
      if (err.code === 'auth/user-not-found') {
        setError('No account found with that email.')
      } else {
        setError(err.message || 'Failed to send code.')
      }
      setLoading(false)
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyCode(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!code) {
      setError('Please enter the code from your email.')
      return
    }
    setLoading(true)
    try {
      await verifyPasswordResetCode(auth, code)
      setSuccess('Code verified! Now set your new password.')
      setStep(3)
    } catch (err) {
      setError('Invalid or expired code. Please request a new one.')
      setLoading(false)
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveNewPassword(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!newPassword) {
      setError('Please enter a new password.')
      return
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      await confirmPasswordReset(auth, code, newPassword)
      setSuccess('Password updated successfully! Redirecting to login...')
      setTimeout(() => navigate('/login'), 1500)
    } catch (err) {
      setError(err.message || 'Failed to reset password.')
      setLoading(false)
    } finally {
      setLoading(false)
    }
  }

  function resendCode() {
    setStep(1)
    setError('')
    setSuccess('')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-orange-500 mb-4">
            <span className="text-white font-bold text-xl">G</span>
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">
            {step === 1 ? 'Reset Password' : step === 2 ? 'Enter Reset Code' : 'Set New Password'}
          </h1>
          <p className="text-zinc-400 mt-2">
            {step === 1 ? 'Enter your email to receive a reset code' : step === 2 ? 'Enter the code sent to your email' : 'Choose a new password for your account'}
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl">
          {step === 1 && (
            <form onSubmit={handleSendCode} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Email</label>
                <input
                  type="text"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full h-12 bg-zinc-950 border border-zinc-700 rounded-xl px-4 text-zinc-100 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                />
              </div>
              {error && (
                <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
                  {error}
                </div>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-orange-500 hover:bg-orange-400 active:bg-orange-600 disabled:opacity-50 rounded-xl font-bold text-white transition-colors"
              >
                {loading ? 'Sending...' : 'Send Reset Code'}
              </button>
            </form>
          )}
          {step === 2 && (
            <div className="space-y-4">
              {success && (
                <div className="rounded-lg bg-green-500/10 border border-green-500/30 px-4 py-3 text-sm text-green-400">
                  {success}
                </div>
              )}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Reset Code</label>
                <p className="text-xs text-zinc-500">Check your email for the code and enter it below.</p>
              </div>
              <input
                type="text"
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="123456"
                maxLength="100"
                className="w-full h-12 bg-zinc-950 border border-zinc-700 rounded-xl px-4 text-zinc-100 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-center letter-spacing-widest"
              />
              {error && (
                <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
                  {error}
                </div>
              )}
              <div className="flex items-center justify-between">
                <button
                  onClick={resendCode}
                  className="text-xs text-zinc-400 hover:text-zinc-200 underline"
                >
                  Resend code
                </button>
                <button
                  onClick={handleVerifyCode}
                  disabled={loading}
                  className="w-1/3 h-12 bg-orange-500 hover:bg-orange-400 active:bg-orange-600 disabled:opacity-50 rounded-xl font-bold text-white transition-colors"
                >
                  {loading ? 'Verifying...' : 'Verify Code'}
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <form onSubmit={handleSaveNewPassword} className="space-y-4">
              {success && (
                <div className="rounded-lg bg-green-500/10 border border-green-500/30 px-4 py-3 text-sm text-green-400">
                  {success}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-12 bg-zinc-950 border border-zinc-700 rounded-xl px-4 text-zinc-100 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-12 bg-zinc-950 border border-zinc-700 rounded-xl px-4 text-zinc-100 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                />
              </div>
              {error && (
                <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
                  {error}
                </div>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-orange-500 hover:bg-orange-400 active:bg-orange-600 disabled:opacity-50 rounded-xl font-bold text-white transition-colors"
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          )}
          <p className="mt-6 text-center text-sm text-zinc-400">
            <button onClick={() => navigate('/login')} className="text-orange-400 hover:text-orange-300 font-semibold underline">
              Back to Log In
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}