import { useCallback, useEffect, useState } from 'react'
import { Loader2, Mail, Reply, Trash2 } from 'lucide-react'
import api from '../api/client'
import { useBreadcrumbs } from '../context/BreadcrumbContext'
import MailCompose from './MailCompose'

const when = (d) => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const pill = 'inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm bg-black/5 dark:bg-white/10'
const card = 'rounded-2xl border border-black/10 dark:border-white/10 p-4'
const quote = (m) => `\n\nOn ${when(m.createdAt)}, you wrote:\n${m.message.split('\n').map((l) => `> ${l}`).join('\n')}`

export default function ContactPanel() {
  const [entries, setEntries] = useState(null)
  const [open, setOpen] = useState(null)
  const [compose, setCompose] = useState(null)
  const [templates, setTemplates] = useState([])
  const [notice, setNotice] = useState('')
  const { setCrumbs } = useBreadcrumbs()

  const load = useCallback(() => api.get('/contact').then((r) => setEntries(r.data)).catch(() => setNotice('Failed to load the form details.')), [])
  const show = (id) => api.get(`/contact/${id}`).then((r) => setOpen(r.data)).catch(() => setNotice('Failed to open the message.'))

  useEffect(() => {
    setCrumbs([{ label: 'Contact Form' }])
    load()
    api.get('/mail/settings').then((r) => setTemplates(r.data.templates)).catch(() => {})
  }, [setCrumbs, load])

  const remove = async () => {
    if (!window.confirm('Delete this form entry for good?')) return
    await api.delete(`/contact/${open.id}`)
    setOpen(null)
    load()
  }

  const sent = (warning) => {
    setCompose(null)
    setNotice(warning || 'Reply sent.')
    show(open.id)
  }

  if (open) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <button className={pill} onClick={() => { setOpen(null); setNotice(''); load() }}>← All entries</button>
          <button className={`${pill} !bg-purple-600 text-white`} onClick={() => setCompose({ to: open.email, subject: 'Re: Your message', body: quote(open), contactId: open.id })}><Reply size={14} /> Reply by email</button>
          <button className={pill} onClick={remove}><Trash2 size={14} /> Delete</button>
        </div>
        {notice && <p role="status" className="text-sm text-amber-500">{notice}</p>}
        <article className={card}>
          <dl className="grid grid-cols-[6rem_1fr] gap-y-2 text-sm">
            <dt className="text-gray-500">Name</dt><dd className="font-medium break-words">{open.name}</dd>
            <dt className="text-gray-500">Email</dt><dd className="break-all">{open.email}</dd>
            <dt className="text-gray-500">Received</dt><dd>{when(open.createdAt)}</dd>
            <dt className="text-gray-500">Message</dt><dd className="whitespace-pre-wrap break-words">{open.message}</dd>
          </dl>
        </article>
        {open.replies.map((r, i) => (
          <article key={i} className={`${card} ${r.direction === 'outbound' ? 'bg-purple-500/5' : 'bg-sky-500/5'}`}>
            <p className="flex flex-wrap justify-between gap-2 text-xs text-gray-500">
              <span>{r.direction === 'outbound' ? 'You replied' : `${open.name} wrote`}: {r.subject}</span>
              <span>{when(r.date)}</span>
            </p>
            <p className="text-sm mt-2 whitespace-pre-wrap break-words">{r.body}</p>
          </article>
        ))}
        {compose && <MailCompose initial={compose} templates={templates} onClose={() => setCompose(null)} onDone={sent} />}
      </div>
    )
  }

  if (!entries) return notice ? <p className="text-sm text-red-500">{notice}</p> : <Loader2 className="animate-spin text-purple-400 mx-auto" />

  return (
    <div className="space-y-2">
      {notice && <p role="status" className="text-sm text-amber-500">{notice}</p>}
      {entries.length === 0 && <p className="text-sm text-gray-500">No one has used the contact form yet.</p>}
      {entries.map((e) => (
        <button key={e.id} onClick={() => { setNotice(''); show(e.id) }} className={`${card} w-full text-left flex items-center gap-3 ${e.isRead ? '' : '!border-purple-500/40 bg-purple-500/10'}`}>
          <Mail size={16} className={e.isRead ? 'text-gray-400 shrink-0' : 'text-purple-500 shrink-0'} />
          <span className="flex-1 min-w-0">
            <span className="flex flex-wrap gap-x-3 text-sm">
              <span className={e.isRead ? '' : 'font-semibold'}>{e.name}</span>
              <span className="text-gray-500 break-all">{e.email}</span>
              {e.replies > 0 && <span className="text-xs text-green-500">Replied</span>}
            </span>
            <span className="block truncate text-xs text-gray-500">{e.message}</span>
          </span>
          <span className="text-xs text-gray-500 shrink-0">{new Date(e.createdAt).toLocaleDateString()}</span>
        </button>
      ))}
    </div>
  )
}
