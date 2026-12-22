import { useState } from 'react'
import { Loader2, Rocket } from 'lucide-react'
import api from '../api/client'

export default function PublishButton() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null) // { ok, text }

  const publish = async () => {
    if (!window.confirm('Publish all saved drafts to the live site?')) return
    setBusy(true)
    setMessage(null)
    try {
      await api.post('/publish')
      setMessage({ ok: true, text: 'Published.' })
    } catch (err) {
      setMessage({ ok: false, text: err.response?.data?.error ?? 'Publishing failed.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mb-4">
      <button onClick={publish} disabled={busy} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white disabled:opacity-60">
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Rocket size={16} />}
        {busy ? 'Publishing...' : 'Publish site'}
      </button>
      {message && <p role="status" className={`text-xs mt-2 ${message.ok ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>{message.text}</p>}
    </div>
  )
}
