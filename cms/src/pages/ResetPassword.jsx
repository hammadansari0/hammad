import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import api from '../api/client'
import PasswordInput from '../components/PasswordInput'
import { inputClass, labelClass } from '../components/editors/formStyles'

export default function ResetPassword({ token, onDone }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (password.length < 8) return setError('New password must be at least 8 characters.')
    if (password !== confirm) return setError('New passwords do not match.')
    setError('')
    setSaving(true)
    try {
      await api.post('/auth/reset-password', { token, newPassword: password })
      setDone(true)
    } catch (err) {
      setError(err.response?.data?.error ?? 'Failed to reset password.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-white dark:bg-gray-950 text-gray-900 dark:text-white">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 p-8 rounded-3xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-white/5">
        <h1 className="text-xl font-bold text-center">Set a new password</h1>
        {done ? (
          <p role="status" className="text-sm text-center text-green-600 dark:text-green-400">Password updated. You can sign in now.</p>
        ) : (
          <>
            <div>
              <label htmlFor="new-password" className={labelClass}>New password</label>
              <PasswordInput id="new-password" autoComplete="new-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div>
              <label htmlFor="confirm-password" className={labelClass}>Confirm new password</label>
              <PasswordInput id="confirm-password" autoComplete="new-password" className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            {error && <p role="alert" className="text-sm text-red-500 dark:text-red-400">{error}</p>}
            <button type="submit" disabled={saving} className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white text-sm font-medium disabled:opacity-60">
              {saving && <Loader2 size={14} className="animate-spin" />}
              {saving ? 'Saving...' : 'Update password'}
            </button>
          </>
        )}
        <button type="button" onClick={onDone} className="block mx-auto text-sm text-purple-600 dark:text-purple-300 hover:underline">
          Back to sign in
        </button>
      </form>
    </div>
  )
}
