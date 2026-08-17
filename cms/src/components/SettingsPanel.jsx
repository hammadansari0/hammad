import { useEffect, useState } from 'react'
import { Loader2, Check } from 'lucide-react'
import api from '../api/client'
import { useBreadcrumbs } from '../context/BreadcrumbContext'
import RepeatableList from './editors/RepeatableList'
import { inputClass, labelClass } from './editors/formStyles'

const PLATFORMS = ['github', 'linkedin', 'mail', 'whatsapp', 'instagram']

export default function SettingsPanel() {
  const [settings, setSettings] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const { setCrumbs } = useBreadcrumbs()

  useEffect(() => {
    setCrumbs([{ label: 'Settings' }])
  }, [])

  useEffect(() => {
    api
      .get('/site-settings')
      .then((res) => setSettings(res.data))
      .catch(() => setError('Failed to load site settings.'))
  }, [])

  const set = (key, value) => setSettings((prev) => ({ ...prev, [key]: value }))

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    setError('')
    try {
      const res = await api.patch('/site-settings', { content: settings })
      setSettings(res.data)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch {
      setError('Failed to save site settings.')
    } finally {
      setSaving(false)
    }
  }

  if (!settings) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 size={24} className="animate-spin text-purple-400" />
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-xl">
      <form onSubmit={handleSave} className="space-y-4">
        <h2 className="text-lg font-semibold">Site Settings</h2>
        <div>
          <label className={labelClass}>Logo text</label>
          <input className={inputClass} value={settings.logoText || ''} onChange={(e) => set('logoText', e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Footer brand name</label>
          <input className={inputClass} value={settings.footerBrandName || ''} onChange={(e) => set('footerBrandName', e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Footer tagline</label>
          <input className={inputClass} value={settings.footerTagline || ''} onChange={(e) => set('footerTagline', e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Footer connect blurb</label>
          <input className={inputClass} value={settings.footerConnectBlurb || ''} onChange={(e) => set('footerConnectBlurb', e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Footer copyright name</label>
          <input className={inputClass} value={settings.footerCopyrightName || ''} onChange={(e) => set('footerCopyrightName', e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Social links (used across Header, Footer, Home)</label>
          <RepeatableList
            items={settings.socialLinks}
            onChange={(items) => set('socialLinks', items)}
            newItem={() => ({ platform: 'github', url: '' })}
            addLabel="Add social link"
            renderItem={(item, update) => (
              <div className="grid grid-cols-[1fr_2fr] gap-2">
                <select className={inputClass} value={item.platform} onChange={(e) => update({ ...item, platform: e.target.value })}>
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <input className={inputClass} value={item.url} onChange={(e) => update({ ...item, url: e.target.value })} placeholder="https://..." />
              </div>
            )}
          />
        </div>

        {error && <p className="text-sm text-red-500 dark:text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white text-sm font-medium disabled:opacity-60"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <Check size={14} /> : null}
          {saving ? 'Saving...' : saved ? 'Saved' : 'Save settings'}
        </button>
      </form>

      <ChangePasswordForm />
    </div>
  )
}

function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess(false)
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.')
      return
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.')
      return
    }
    setSaving(true)
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword })
      setSuccess(true)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch {
      setError('Failed to change password — check your current password.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-lg font-semibold">Change Password</h2>
      <div>
        <label className={labelClass}>Current password</label>
        <input type="password" className={inputClass} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>New password</label>
        <input type="password" className={inputClass} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>Confirm new password</label>
        <input type="password" className={inputClass} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
      </div>
      {error && <p className="text-sm text-red-500 dark:text-red-400">{error}</p>}
      {success && <p className="text-sm text-green-600 dark:text-green-400">Password updated.</p>}
      <button
        type="submit"
        disabled={saving}
        className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 border border-black/10 dark:border-white/15 text-sm font-medium disabled:opacity-60"
      >
        {saving && <Loader2 size={14} className="animate-spin" />}
        {saving ? 'Updating...' : 'Update password'}
      </button>
    </form>
  )
}
