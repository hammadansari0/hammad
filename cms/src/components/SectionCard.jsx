import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { motion, AnimatePresence } from 'framer-motion'
import { GripVertical, Eye, EyeOff, Trash2, ChevronDown, Loader2, Check, Lock, UploadCloud, Undo2 } from 'lucide-react'
import api from '../api/client'
import { getEditorForType } from './editors'

export default function SectionCard({ section, onUpdated, onDeleted }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id })
  const [expanded, setExpanded] = useState(false)
  const [content, setContent] = useState(section.draftContent ?? section.content)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [publishing, setPublishing] = useState(false)

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const Editor = getEditorForType(section.type)

  const toggleVisibility = async () => {
    setBusy(true)
    try {
      const res = await api.patch(`/sections/${section.id}/visibility`, { isVisible: !section.isVisible })
      onUpdated(res.data)
    } catch {
      setError('Failed to toggle visibility.')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${section.title}"? This cannot be undone.`)) return
    setBusy(true)
    try {
      await api.delete(`/sections/${section.id}`)
      onDeleted(section.id)
    } catch {
      setError('Failed to delete section.')
      setBusy(false)
    }
  }

  // Saves the current edits as a DRAFT — the live public site is unaffected
  // until "Publish" is pressed. Preview (Dashboard's Preview button) shows
  // the draft.
  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    setError('')
    try {
      const res = await api.patch(`/sections/${section.id}/content`, { content })
      onUpdated(res.data)
      setContent(res.data.draftContent ?? res.data.content)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch {
      setError('Failed to save changes.')
    } finally {
      setSaving(false)
    }
  }

  const handlePublish = async () => {
    setPublishing(true)
    setError('')
    try {
      const res = await api.post(`/sections/${section.id}/publish`)
      onUpdated(res.data)
      setContent(res.data.content)
    } catch {
      setError('Failed to publish.')
    } finally {
      setPublishing(false)
    }
  }

  const handleDiscardDraft = async () => {
    if (!window.confirm('Discard the unpublished draft and revert to the live version?')) return
    setPublishing(true)
    setError('')
    try {
      const res = await api.post(`/sections/${section.id}/discard-draft`)
      onUpdated(res.data)
      setContent(res.data.content)
    } catch {
      setError('Failed to discard draft.')
    } finally {
      setPublishing(false)
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-2xl bg-gray-50 dark:bg-white/5 border border-black/10 dark:border-white/10 overflow-hidden"
    >
      <div className="flex items-center gap-3 p-4">
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 touch-none"
          title="Drag to reorder"
        >
          <GripVertical size={18} />
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium truncate">{section.title}</span>
            <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-gray-500 dark:text-gray-400">
              {section.type}
            </span>
            {!section.isVisible && (
              <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-600 dark:text-yellow-400">
                Hidden
              </span>
            )}
            {section.hasDraft && (
              <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-300">
                Unpublished draft
              </span>
            )}
          </div>
        </div>

        <button
          onClick={toggleVisibility}
          disabled={busy}
          className="p-2 rounded-lg bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-50"
          title={section.isVisible ? 'Hide section' : 'Show section'}
        >
          {section.isVisible ? <Eye size={16} /> : <EyeOff size={16} className="text-yellow-500 dark:text-yellow-400" />}
        </button>

        {section.isRemovable ? (
          <button
            onClick={handleDelete}
            disabled={busy}
            className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 dark:text-red-400 disabled:opacity-50"
            title="Delete section"
          >
            <Trash2 size={16} />
          </button>
        ) : (
          <span className="p-2 rounded-lg text-gray-400 dark:text-gray-600" title="Original sections can't be deleted">
            <Lock size={16} />
          </span>
        )}

        <button
          onClick={() => setExpanded((v) => !v)}
          className="p-2 rounded-lg bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10"
          title="Edit content"
        >
          <ChevronDown size={16} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="p-4 pt-0 space-y-4 border-t border-black/10 dark:border-white/10 mt-1">
              <Editor content={content} onChange={setContent} />

              {error && <p className="text-sm text-red-500 dark:text-red-400">{error}</p>}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-sm font-medium disabled:opacity-60"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <Check size={14} /> : null}
                  {saving ? 'Saving...' : saved ? 'Saved as draft' : 'Save as draft'}
                </button>

                <button
                  onClick={handlePublish}
                  disabled={publishing || !section.hasDraft}
                  title={section.hasDraft ? 'Make the saved draft live' : 'No pending draft to publish'}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/15 text-sm font-medium disabled:opacity-40 hover:bg-black/10 dark:hover:bg-white/20 transition-colors"
                >
                  {publishing ? <Loader2 size={14} className="animate-spin" /> : <UploadCloud size={14} />}
                  Publish
                </button>

                {section.hasDraft && (
                  <button
                    onClick={handleDiscardDraft}
                    disabled={publishing}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm text-gray-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 transition-colors disabled:opacity-40"
                  >
                    <Undo2 size={14} />
                    Discard draft
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
