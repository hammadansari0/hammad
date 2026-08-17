import { useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2, X, Paperclip, Send, File as FileIcon, UploadCloud } from 'lucide-react'

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB, must match server/src/middleware/emailUpload.js
const MAX_FILES = 5

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
  if (bytes >= 1024) return `${Math.round(bytes / 1024)}KB`
  return `${bytes}B`
}

export default function ComposeModal({ title, to: initialTo, toReadOnly, subject: initialSubject, onClose, onSend, onSent }) {
  const [to, setTo] = useState(initialTo || '')
  const [subject, setSubject] = useState(initialSubject || '')
  const [body, setBody] = useState('')
  const [files, setFiles] = useState([])
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [dragActive, setDragActive] = useState(false)

  const addFiles = (incoming) => {
    setError('')
    setFiles((prev) => {
      const next = [...prev]
      for (const f of incoming) {
        if (next.length >= MAX_FILES) {
          setError(`You can attach up to ${MAX_FILES} files.`)
          break
        }
        if (f.size > MAX_FILE_SIZE) {
          setError(`"${f.name}" is over the 10MB limit.`)
          continue
        }
        next.push(f)
      }
      return next
    })
  }

  const handleFiles = (e) => {
    addFiles(Array.from(e.target.files))
    e.target.value = ''
  }
  const removeFile = (idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))

  const handleDrop = (e) => {
    e.preventDefault()
    setDragActive(false)
    addFiles(Array.from(e.dataTransfer.files))
  }
  const handleDragOver = (e) => {
    e.preventDefault()
    setDragActive(true)
  }
  const handleDragLeave = (e) => {
    e.preventDefault()
    setDragActive(false)
  }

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
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send email.')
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
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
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

        <div className="px-5 pb-3">
          <label
            className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed text-center py-5 cursor-pointer transition-colors ${
              dragActive
                ? 'border-purple-400 bg-purple-500/10'
                : 'border-black/10 dark:border-white/10 hover:border-purple-400/60'
            }`}
          >
            <UploadCloud size={20} className={dragActive ? 'text-purple-500' : 'text-gray-400'} />
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Drag & drop files here, or <span className="text-purple-500 font-medium">browse</span>
            </span>
            <span className="text-[11px] text-gray-400 dark:text-gray-500">Up to {MAX_FILES} files, 10MB each</span>
            <input type="file" multiple className="hidden" onChange={handleFiles} />
          </label>
        </div>

        {files.length > 0 && (
          <div className="px-5 pb-2 flex flex-wrap gap-2">
            {files.map((f, i) => (
              <span key={i} className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/10">
                <FileIcon size={12} />
                <span className="max-w-[140px] truncate">{f.name}</span>
                <span className="text-gray-400">{formatSize(f.size)}</span>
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
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white text-sm font-medium disabled:opacity-60"
          >
            {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            {sending ? 'Sending...' : 'Send'}
          </button>
        </div>
      </motion.form>
    </div>
  )
}
