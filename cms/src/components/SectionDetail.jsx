import { useState } from 'react'
import { Loader2, Check, UploadCloud, Undo2 } from 'lucide-react'
import api from '../api/client'
import { getEditorForType } from './editors'

export default function SectionDetail({ section, onUpdated }) {
  const [content, setContent] = useState(section.draftContent ?? section.content)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [publishing, setPublishing] = useState(false)

  const Editor = getEditorForType(section.type)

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
    <div className="space-y-4">
      <div className="rounded-2xl bg-gray-50 dark:bg-white/5 border border-black/10 dark:border-white/10 p-4 sm:p-6 space-y-4">
        <Editor content={content} onChange={setContent} />

        {error && <p className="text-sm text-red-500 dark:text-red-400">{error}</p>}

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/10 dark:border-white/10">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white text-sm font-medium disabled:opacity-60"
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
    </div>
  )
}
