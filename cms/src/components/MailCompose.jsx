import { useState } from 'react'
import { Loader2, Paperclip, Send, X } from 'lucide-react'
import api from '../api/client'
import { inputClass, textareaClass } from './editors/formStyles'

const MAX_FILE_SIZE = 10 * 1024 * 1024 // must match server/src/middleware/emailUpload.js
const MAX_FILES = 5

export default function MailCompose({ initial, templates, onClose, onDone }) {
  const [form, setForm] = useState({ to: '', cc: '', bcc: '', subject: '', body: '', ...initial })
  const [files, setFiles] = useState([])
  const [showCopies, setShowCopies] = useState(Boolean(initial.cc || initial.bcc))
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [touched, setTouched] = useState(false)

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setTouched(true)
  }

  const addFiles = (e) => {
    const incoming = [...e.target.files]
    e.target.value = ''
    setError('')
    if (incoming.some((f) => f.size > MAX_FILE_SIZE)) return setError('Each file must be under 10MB.')
    if (files.length + incoming.length > MAX_FILES) return setError(`You can attach up to ${MAX_FILES} files.`)
    setFiles((list) => [...list, ...incoming])
    setTouched(true)
  }

  const submit = async (kind) => {
    setBusy(kind)
    setError('')
    const data = new FormData()
    Object.entries(form).forEach(([key, value]) => value && data.append(key, value))
    files.forEach((f) => data.append('attachments', f))
    try {
      const res = await api.post(`/mail/${kind}`, data)
      onDone(res.data.warning)
    } catch (err) {
      setError(err.response?.data?.error || (kind === 'send' ? 'Failed to send.' : 'Failed to save the draft.'))
      setBusy('')
    }
  }

  const close = () => {
    if (touched && !window.confirm('Discard this message? Use "Save draft" to keep it.')) return
    onClose()
  }

  const row = (key, label) => (
    <label className="flex items-center gap-3">
      <span className="text-xs text-gray-500 w-14 shrink-0">{label}</span>
      <input className={inputClass} value={form[key]} onChange={set(key)} />
    </label>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 sm:px-4">
      <form
        onSubmit={(e) => { e.preventDefault(); submit('send') }}
        className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-gray-900 text-gray-900 dark:text-white border border-black/10 dark:border-white/10 p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">New message</h3>
          <button type="button" onClick={close} aria-label="Close"><X size={18} /></button>
        </div>
        {row('to', 'To')}
        {showCopies ? <>{row('cc', 'CC')}{row('bcc', 'BCC')}</> : <button type="button" className="text-xs text-purple-500" onClick={() => setShowCopies(true)}>Add CC / BCC</button>}
        {row('subject', 'Subject')}
        {templates.length > 0 && (
          <select
            aria-label="Insert a saved reply"
            className={inputClass}
            value=""
            onChange={(e) => { setForm((f) => ({ ...f, body: `${templates[e.target.value].body}${f.body ? `\n\n${f.body}` : ''}` })); setTouched(true) }}
          >
            <option value="">Insert a saved reply…</option>
            {templates.map((t, i) => <option key={t.name} value={i}>{t.name}</option>)}
          </select>
        )}
        <textarea aria-label="Message" rows={10} className={textareaClass} value={form.body} onChange={set('body')} />

        {initial.carriedNames?.length > 0 && <p className="text-xs text-gray-500">Also attached: {initial.carriedNames.join(', ')}</p>}
        {files.map((f, i) => (
          <p key={i} className="text-xs flex items-center gap-2">
            {f.name}
            <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((l) => l.filter((_, x) => x !== i))}><X size={12} /></button>
          </p>
        ))}
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

        <div className="flex items-center gap-3">
          <label className="p-2 rounded-lg bg-black/5 dark:bg-white/5 cursor-pointer" title="Attach files">
            <Paperclip size={16} />
            <input type="file" multiple className="hidden" onChange={addFiles} />
          </label>
          <button type="button" disabled={Boolean(busy)} onClick={() => submit('drafts')} className="ml-auto px-4 py-2 rounded-full text-sm bg-black/5 dark:bg-white/10 disabled:opacity-50">
            {busy === 'drafts' ? 'Saving…' : 'Save draft'}
          </button>
          <button type="submit" disabled={Boolean(busy)} className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white text-sm font-medium disabled:opacity-60">
            {busy === 'send' ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Send
          </button>
        </div>
      </form>
    </div>
  )
}
