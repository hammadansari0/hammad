import { useEffect, useRef, useState } from 'react'
import { Archive, Loader2, Pin, Plus, Trash2 } from 'lucide-react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import api from '../api/client'
import { useBreadcrumbs } from '../context/BreadcrumbContext'
import { inputClass, textareaClass } from './editors/formStyles'

const VIEWS = { active: 'Notes', archived: 'Archive', trashed: 'Trash' }
const inView = (n, view) => (view === 'trashed' ? n.trashed : !n.trashed && n.archived === (view === 'archived'))
const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time

function Editor({ note, onSaved, onDeleted, onClose }) {
  const [draft, setDraft] = useState(note)
  const [tags, setTags] = useState(note.tags.join(', '))
  const [preview, setPreview] = useState(false)
  const [status, setStatus] = useState('Saved')
  const timer = useRef(null)
  const pending = useRef(null)

  const flush = async () => {
    clearTimeout(timer.current)
    const next = pending.current
    if (!next) return
    pending.current = null
    try {
      const res = await api.put(`/notes/${next.id}`, next)
      onSaved(res.data)
      setStatus('Saved')
    } catch {
      pending.current = next
      setStatus('Not saved. Check your connection.')
    }
  }

  // Autosave after a pause in typing, and when the editor closes.
  const change = (patch, now = false) => {
    const next = { ...draft, ...patch }
    setDraft(next)
    pending.current = next
    setStatus('Saving...')
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, now ? 0 : 800)
  }
  const flushRef = useRef(flush)
  flushRef.current = flush
  useEffect(() => () => { flushRef.current() }, [])

  const remove = async () => {
    if (!window.confirm('Delete this note for good?')) return
    pending.current = null
    await api.delete(`/notes/${draft.id}`)
    onDeleted(draft.id)
  }

  const chip = (active) => `inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs ${active ? 'bg-purple-500 text-white' : 'bg-black/5 dark:bg-white/10'}`

  return (
    <div className="space-y-3 max-w-2xl">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={async () => { await flush(); onClose() }} className={chip(false)}>← All notes</button>
        <button onClick={() => change({ pinned: !draft.pinned }, true)} className={chip(draft.pinned)}><Pin size={12} /> Pin</button>
        <button onClick={() => change({ archived: !draft.archived }, true)} className={chip(draft.archived)}><Archive size={12} /> Archive</button>
        <button onClick={() => change({ trashed: !draft.trashed }, true)} className={chip(draft.trashed)}><Trash2 size={12} /> {draft.trashed ? 'Restore' : 'Trash'}</button>
        {draft.trashed && <button onClick={remove} className="text-xs text-red-500">Delete for good</button>}
        <button onClick={() => setPreview((v) => !v)} className={chip(preview)}>Preview</button>
        <span role="status" className="text-xs text-gray-500 ml-auto">{status}</span>
      </div>
      <input aria-label="Title" className={inputClass} placeholder="Title" value={draft.title} onChange={(e) => change({ title: e.target.value })} />
      {preview ? (
        <div className="min-h-64 space-y-2 text-sm [&_h1]:text-xl [&_h2]:text-lg [&_h1,&_h2,&_h3]:font-semibold [&_ul]:list-disc [&_ol]:list-decimal [&_ul,&_ol]:pl-5 [&_a]:text-purple-500 [&_code]:font-mono">
          <Markdown remarkPlugins={[remarkGfm]}>{draft.body}</Markdown>
        </div>
      ) : (
        <textarea aria-label="Note" rows={14} className={textareaClass} placeholder="Markdown. Start a line with - [ ] for a checklist." value={draft.body} onChange={(e) => change({ body: e.target.value })} />
      )}
      <input
        aria-label="Tags"
        className={inputClass}
        placeholder="Tags, separated by commas"
        value={tags}
        onChange={(e) => { setTags(e.target.value); change({ tags: e.target.value.split(',') }) }}
      />
      <label className="flex items-center gap-2 text-sm">
        Remind me on
        <input type="date" className={`${inputClass} !w-auto`} value={draft.remindOn ?? ''} onChange={(e) => change({ remindOn: e.target.value || null })} />
      </label>
      {draft.linkType && <p className="text-xs text-gray-500">Linked to {draft.linkType}: {draft.linkRef}</p>}
    </div>
  )
}

export default function NotesPanel() {
  const [notes, setNotes] = useState(null)
  const [view, setView] = useState('active')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(null)
  const [error, setError] = useState('')
  const { setCrumbs } = useBreadcrumbs()

  useEffect(() => {
    setCrumbs([{ label: 'Notes' }])
    api.get('/notes').then((res) => setNotes(res.data)).catch(() => setError('Failed to load notes.'))
  }, [setCrumbs])

  if (error) return <p className="text-sm text-red-500">{error}</p>
  if (!notes) return <Loader2 className="animate-spin text-purple-400 mx-auto" />

  if (open) {
    return (
      <Editor
        key={open.id}
        note={open}
        onClose={() => setOpen(null)}
        onSaved={(saved) => setNotes((list) => list.map((n) => (n.id === saved.id ? saved : n)))}
        onDeleted={(id) => { setNotes((list) => list.filter((n) => n.id !== id)); setOpen(null) }}
      />
    )
  }

  const create = async () => {
    const res = await api.post('/notes', {})
    setNotes((list) => [res.data, ...list])
    setOpen(res.data)
  }

  const q = query.trim().toLowerCase()
  const shown = notes
    .filter((n) => inView(n, view) && (!q || `${n.title} ${n.body} ${n.tags.join(' ')}`.toLowerCase().includes(q)))
    .sort((a, b) => b.pinned - a.pinned)

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex flex-wrap gap-2 items-center">
        {Object.entries(VIEWS).map(([key, label]) => (
          <button key={key} onClick={() => setView(key)} className={`px-4 py-1.5 rounded-full text-sm ${view === key ? 'bg-purple-500 text-white' : 'bg-black/5 dark:bg-white/5'}`}>{label}</button>
        ))}
        <button onClick={create} className="ml-auto inline-flex items-center gap-1 px-4 py-1.5 rounded-full text-sm bg-black/5 dark:bg-white/10"><Plus size={14} /> New note</button>
      </div>
      <input aria-label="Search notes" className={inputClass} placeholder="Search notes and tags" value={query} onChange={(e) => setQuery(e.target.value)} />
      {shown.length === 0 && <p className="text-sm text-gray-500">Nothing here.</p>}
      {shown.map((n) => (
        <button key={n.id} onClick={() => setOpen(n)} className="w-full text-left rounded-2xl border border-black/10 dark:border-white/10 p-4 hover:bg-black/5 dark:hover:bg-white/5">
          <p className="font-medium flex items-center gap-2">{n.pinned && <Pin size={13} className="text-purple-500" />}{n.title || 'Untitled'}</p>
          <p className="text-xs text-gray-500 line-clamp-2">{n.body}</p>
          <p className="text-xs mt-1 flex flex-wrap gap-2">
            {n.tags.map((t) => <span key={t} className="text-purple-500">#{t}</span>)}
            {n.remindOn && <span className={n.remindOn <= today() ? 'text-amber-500 font-medium' : 'text-gray-500'}>Reminder {n.remindOn}</span>}
          </p>
        </button>
      ))}
    </div>
  )
}
