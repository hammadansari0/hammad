import { useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2, X } from 'lucide-react'
import api from '../api/client'

export default function AddSectionModal({ onClose, onCreated }) {
  const [title, setTitle] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Please enter a title.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const res = await api.post('/sections', { title: title.trim() })
      onCreated(res.data)
    } catch {
      setError('Failed to create section.')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4" onClick={onClose}>
      <motion.form
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="relative w-full max-w-sm p-6 rounded-3xl bg-white dark:bg-gray-900 text-gray-900 dark:text-white border border-black/10 dark:border-white/10 space-y-4"
      >
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 dark:hover:text-gray-300">
          <X size={18} />
        </button>
        <h3 className="text-lg font-semibold">Add Section</h3>
        <div>
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Title</label>
          <input
            autoFocus
            className="w-full rounded-xl px-4 py-2.5 bg-gray-100 dark:bg-white/5 border border-gray-300 dark:border-white/15 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Testimonials"
          />
        </div>
        {error && <p className="text-sm text-red-500 dark:text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white font-medium disabled:opacity-60"
        >
          {saving && <Loader2 size={14} className="animate-spin" />}
          {saving ? 'Creating...' : 'Create section'}
        </button>
      </motion.form>
    </div>
  )
}
