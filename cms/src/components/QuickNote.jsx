import { useState } from 'react'
import { StickyNote } from 'lucide-react'
import api from '../api/client'
import { textareaClass } from './editors/formStyles'

// A note from any screen. `link` ties it to what you were looking at.
export default function QuickNote({ link, label }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [status, setStatus] = useState('')

  const save = async (e) => {
    e.preventDefault()
    if (!text.trim()) return
    const [first] = text.trim().split('\n')
    try {
      await api.post('/notes', { title: first.slice(0, 80), body: text, ...link })
      setText('')
      setStatus('')
      setOpen(false)
    } catch {
      setStatus('Not saved. Try again.')
    }
  }

  if (label && !open) {
    return <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm bg-black/5 dark:bg-white/10"><StickyNote size={14} /> {label}</button>
  }
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} aria-label="Quick note" title="Quick note" className="fixed bottom-5 right-5 z-40 p-3.5 rounded-full bg-purple-600 text-white shadow-lg">
        <StickyNote size={20} />
      </button>
    )
  }
  return (
    <form onSubmit={save} className="fixed bottom-5 right-5 z-40 w-[min(20rem,calc(100vw-2.5rem))] space-y-2 rounded-2xl border border-black/10 dark:border-white/15 bg-white dark:bg-gray-900 p-3 shadow-2xl">
      <textarea autoFocus aria-label="Quick note text" rows={5} className={textareaClass} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex items-center justify-end gap-3 text-sm">
        {status && <span className="text-red-500 mr-auto">{status}</span>}
        <button type="button" onClick={() => setOpen(false)}>Cancel</button>
        <button type="submit" className="px-4 py-1.5 rounded-full bg-purple-600 text-white">Save note</button>
      </div>
    </form>
  )
}
