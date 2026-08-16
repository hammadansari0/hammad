import { useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2, X, Paperclip, Send, File as FileIcon } from 'lucide-react'

export default function ComposeModal({ title, to: initialTo, toReadOnly, subject: initialSubject, onClose, onSend, onSent }) {
  const [to, setTo] = useState(initialTo || '')
  const [subject, setSubject] = useState(initialSubject || '')
  const [body, setBody] = useState('')
  const [files, setFiles] = useState([])
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const handleFiles = (e) => {
    setFiles((prev) => [...prev, ...Array.from(e.target.files)])
    e.target.value = ''
  }
  const removeFile = (idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!to.trim() || !subject.trim() || !body.trim()) {
      setError('To, subject, and body are required.')
      return
    }
    setSending(true)
    setError('')
    const formData = new FormData()
    formData.append('to', to.trim())
    formData.append('subject', subject.trim())
    formData.append('body', body.trim())
    files.forEach((f) => formData.append('attachments', f))
    try {
      const record = await onSend(formData)
      onSent(record)
    } catch {
      setError('Failed to send email.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 px-0 sm:px-4" onClick={onClose}>
      <motion.form
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="relative w-full sm:max-w-lg max-h-[90vh] overflow-y-auto scrollbar-hide rounded-t-3xl sm:rounded-3xl bg-white dark:bg-gray-900 text-gray-900 dark:text-white border border-black/10 dark:border-white/10"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/10 dark:border-white/10">
          <h3 className="text-sm font-semibold">{title}</h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-300">
            <X size={18} />
          </button>
        </div>

        <div className="divide-y divide-black/10 dark:divide-white/10">
          <div className="flex items-center px-5 py-2.5 gap-3">
            <span className="text-xs text-gray-500 w-14 shrink-0">To</span>
            <input
              type="email"
              readOnly={toReadOnly}
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="flex-1 bg-transparent text-sm focus:outline-none"
              placeholder="recipient@example.com"
            />
          </div>
          <div className="flex items-center px-5 py-2.5 gap-3">
            <span className="text-xs text-gray-500 w-14 shrink-0">Subject</span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="flex-1 bg-transparent text-sm focus:outline-none"
              placeholder="Subject"
            />
          </div>
        </div>

        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={8}
          placeholder="Write your message..."
          className="w-full px-5 py-3 bg-transparent text-sm focus:outline-none resize-none"
        />

        {files.length > 0 && (
          <div className="px-5 pb-2 flex flex-wrap gap-2">
            {files.map((f, i) => (
              <span key={i} className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/10">
                <FileIcon size={12} />
                <span className="max-w-[140px] truncate">{f.name}</span>
                <button type="button" onClick={() => removeFile(i)} className="text-gray-400 hover:text-red-500">
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}

        {error && <p className="px-5 pb-2 text-sm text-red-500 dark:text-red-400">{error}</p>}

        <div className="flex items-center justify-between px-5 py-4 border-t border-black/10 dark:border-white/10">
          <label
            className="p-2 rounded-lg bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            title="Attach files"
          >
            <Paperclip size={16} />
            <input type="file" multiple className="hidden" onChange={handleFiles} />
          </label>
          <button
            type="submit"
            disabled={sending}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-sm font-medium disabled:opacity-60"
          >
            {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            {sending ? 'Sending...' : 'Send'}
          </button>
        </div>
      </motion.form>
    </div>
  )
}
