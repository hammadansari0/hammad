import { useCallback, useEffect, useState } from 'react'
import { Loader2, Paperclip, PenSquare, RefreshCw, Star } from 'lucide-react'
import api from '../api/client'
import { useBreadcrumbs } from '../context/BreadcrumbContext'
import { useSessionState } from '../utils/usePersistentState'
import { inputClass, textareaClass } from './editors/formStyles'
import { enablePush } from '../utils/push'
import MailCompose from './MailCompose'
import QuickNote from './QuickNote'

const FOLDERS = { inbox: 'Inbox', sent: 'Sent', drafts: 'Drafts', junk: 'Spam', trash: 'Trash', archive: 'Archive' }
const pill = 'px-3 py-1.5 rounded-full text-xs bg-black/5 dark:bg-white/10 disabled:opacity-50'
const list = (people) => (people ?? []).map((p) => (p.name ? `${p.name} <${p.email}>` : p.email)).join(', ')
const size = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)}MB` : `${Math.ceil(b / 1024)}KB`)
const when = (d) => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

// Received HTML is shown in a frame with no scripts and no access to the CMS.
// Remote images stay blocked until asked for, since they reveal that you read it.
function Body({ message }) {
  const [images, setImages] = useState(false)
  if (!message.html) return <p className="text-sm whitespace-pre-wrap break-words">{message.text}</p>
  const csp = `default-src 'none'; style-src 'unsafe-inline'; img-src data:${images ? ' https:' : ''}`
  const doc = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><style>body{margin:12px;font-family:sans-serif;overflow-wrap:break-word}img{max-width:100%;height:auto}</style>${message.html}`
  return (
    <div className="space-y-2">
      {!images && /<img[^>]+src="https?:/i.test(message.html) && <button onClick={() => setImages(true)} className={pill}>Load remote images</button>}
      <iframe title="Message" sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={doc} className="w-full h-[55vh] rounded-xl bg-white" />
    </div>
  )
}

const quote = (m) => `\n\nOn ${when(m.sentAt)}, ${m.fromName || m.fromEmail} wrote:\n${m.text.split('\n').map((l) => `> ${l}`).join('\n')}`
const prefixed = (prefix, subject) => (new RegExp(`^${prefix}:`, 'i').test(subject) ? subject : `${prefix}: ${subject}`)

function replyTo(m, address, all) {
  const mine = m.fromEmail === address.toLowerCase()
  const others = (people) => (people ?? []).filter((p) => p.email !== address.toLowerCase())
  const to = mine ? others(m.to) : [{ name: m.fromName, email: m.fromEmail }]
  const cc = all ? [...(mine ? [] : others(m.to)), ...others(m.cc)] : []
  return { to: to.map((p) => p.email).join(', '), cc: cc.map((p) => p.email).join(', '), subject: prefixed('Re', m.subject), body: quote(m), parentId: m.id }
}

function MailSettings({ settings, onSaved, onClose }) {
  const [draft, setDraft] = useState(settings)
  const [status, setStatus] = useState('')
  const template = (i, patch) => setDraft((d) => ({ ...d, templates: d.templates.map((t, x) => (x === i ? { ...t, ...patch } : t)) }))
  const save = async () => {
    try {
      const res = await api.put('/mail/settings', draft)
      setDraft(res.data)
      onSaved(res.data)
      setStatus('Saved.')
    } catch {
      setStatus('Failed to save.')
    }
  }
  return (
    <div className="space-y-3 max-w-2xl">
      <button onClick={onClose} className={pill}>← Back to mail</button>
      <label className="block text-sm">Signature
        <textarea rows={3} className={textareaClass} value={draft.signature} onChange={(e) => setDraft((d) => ({ ...d, signature: e.target.value }))} />
      </label>
      <p className="text-sm font-medium">Saved replies</p>
      {draft.templates.map((t, i) => (
        <div key={i} className="space-y-2 rounded-2xl border border-black/10 dark:border-white/10 p-3">
          <input aria-label="Name" className={inputClass} placeholder="Name" value={t.name} onChange={(e) => template(i, { name: e.target.value })} />
          <textarea aria-label="Text" rows={3} className={textareaClass} value={t.body} onChange={(e) => template(i, { body: e.target.value })} />
          <button onClick={() => setDraft((d) => ({ ...d, templates: d.templates.filter((_, x) => x !== i) }))} className="text-xs text-red-500">Remove</button>
        </div>
      ))}
      <div className="flex gap-3 items-center">
        <button onClick={() => setDraft((d) => ({ ...d, templates: [...d.templates, { name: '', body: '' }] }))} className={pill}>+ Saved reply</button>
        <button onClick={save} className="px-4 py-2 rounded-full text-sm bg-purple-600 text-white">Save</button>
        <span role="status" className="text-xs text-gray-500">{status}</span>
      </div>
    </div>
  )
}

export default function MailPanel() {
  const [folder, setFolder] = useSessionState('cms:mail:folder', 'inbox')
  const [openId, setOpenId] = useSessionState('cms:mail:open', null)
  const [info, setInfo] = useState(null)
  const [settings, setSettings] = useState({ signature: '', templates: [] })
  const [threads, setThreads] = useState(null)
  const [more, setMore] = useState(null)
  const [messages, setMessages] = useState(null)
  const [query, setQuery] = useState('')
  const [starred, setStarred] = useState(false)
  const [selected, setSelected] = useState([])
  const [compose, setCompose] = useState(null)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const { setCrumbs } = useBreadcrumbs()

  const fail = (err) => setNotice(err.response?.data?.error || 'Something went wrong.')

  const load = useCallback(
    async (before) => {
      const res = await api.get('/mail/messages', { params: { folder, q: query, starred: starred ? 1 : undefined, before } })
      setThreads((old) => (before ? [...old, ...res.data.threads] : res.data.threads))
      setMore(res.data.more)
      api.get('/mail/folders').then((r) => setInfo(r.data))
    },
    [folder, query, starred]
  )

  useEffect(() => {
    setCrumbs([{ label: 'Mail' }])
    api.get('/mail/folders').then((r) => setInfo(r.data)).catch(fail)
    api.get('/mail/settings').then((r) => setSettings(r.data)).catch(fail)
  }, [setCrumbs])

  useEffect(() => {
    setSelected([])
    const timer = setTimeout(() => load().catch(fail), query ? 300 : 0)
    return () => clearTimeout(timer)
  }, [load, query])

  useEffect(() => {
    if (!openId) return setMessages(null)
    api.get(`/mail/messages/${openId}`).then((r) => setMessages(r.data)).catch(() => setOpenId(null))
  }, [openId, setOpenId])

  const refresh = async () => {
    setBusy(true)
    setNotice('')
    try {
      await api.post('/mail/sync')
      await load()
    } catch (err) {
      fail(err)
    }
    setBusy(false)
  }

  const act = async (ids, action) => {
    if (action === 'delete' && !window.confirm(folder === 'trash' ? 'Delete for good?' : 'Move to Trash?')) return
    setBusy(true)
    setNotice('')
    try {
      await api.post('/mail/actions', { ids, action })
      setSelected([])
      if (!['read', 'star', 'unstar'].includes(action)) setOpenId(null)
      await load()
    } catch (err) {
      fail(err)
    }
    setBusy(false)
  }

  const open = async (thread) => {
    setNotice('')
    if (folder !== 'drafts') return setOpenId(thread.id)
    try {
      const [draft] = (await api.get(`/mail/messages/${thread.id}`)).data.filter((m) => m.id === thread.id)
      setCompose({
        to: list(draft.to), cc: list(draft.cc), bcc: list(draft.bcc), subject: draft.subject, body: draft.text,
        draftId: draft.id, carryFrom: draft.attachments.length ? draft.id : undefined, carriedNames: draft.attachments.map((a) => a.filename),
      })
    } catch (err) {
      fail(err)
    }
  }

  const done = async (warning) => {
    setCompose(null)
    setNotice(warning || '')
    await load().catch(fail)
  }

  const notifications = async () => {
    try {
      await enablePush(info.pushKey)
      setNotice('Notifications are on for this device.')
    } catch (err) {
      setNotice(err.message)
    }
  }

  if (editing) return <MailSettings settings={settings} onSaved={setSettings} onClose={() => setEditing(false)} />

  const actions = (ids) => (
    <>
      {folder !== 'inbox' && <button disabled={busy} className={pill} onClick={() => act(ids, 'inbox')}>Move to Inbox</button>}
      {folder === 'inbox' && <button disabled={busy} className={pill} onClick={() => act(ids, 'archive')}>Archive</button>}
      {folder !== 'junk' && folder !== 'sent' && <button disabled={busy} className={pill} onClick={() => act(ids, 'junk')}>Spam</button>}
      <button disabled={busy} className={pill} onClick={() => act(ids, 'unread')}>Mark unread</button>
      <button disabled={busy} className={pill} onClick={() => act(ids, 'delete')}>Delete</button>
    </>
  )
  const composer = compose && <MailCompose initial={compose} templates={settings.templates} onClose={() => setCompose(null)} onDone={done} />

  if (openId) {
    if (!messages) return <Loader2 className="animate-spin text-purple-400 mx-auto" />
    const last = messages[messages.length - 1]
    const ids = messages.map((m) => m.id)
    return (
      <div className="space-y-3 max-w-3xl">
        <div className="flex flex-wrap gap-2">
          <button className={pill} onClick={() => { setOpenId(null); load().catch(fail) }}>← {FOLDERS[folder]}</button>
          {actions(ids)}
        </div>
        {notice && <p role="status" className="text-sm text-amber-500">{notice}</p>}
        <h2 className="text-lg font-semibold break-words">{last?.subject || '(no subject)'}</h2>
        {messages.map((m) => (
          <article key={m.id} className="rounded-2xl border border-black/10 dark:border-white/10 p-4 space-y-2">
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <div className="min-w-0">
                <p className="font-medium break-all">{m.fromName} &lt;{m.fromEmail}&gt; {m.isWebsite && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-500">Website</span>}</p>
                <p className="text-xs text-gray-500 break-all">to {list(m.to)}{m.cc.length > 0 && `, cc ${list(m.cc)}`}</p>
              </div>
              <span className="text-xs text-gray-500">{when(m.sentAt)}</span>
            </div>
            <Body message={m} />
            {m.attachments.map((a) => (
              <a key={a.index} href={`/api/cms/mail/messages/${m.id}/attachments/${a.index}`} className="inline-flex items-center gap-1.5 mr-2 text-xs px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/10">
                <Paperclip size={11} /> {a.filename} · {size(a.size)}
              </a>
            ))}
            <div className="flex flex-wrap gap-2 pt-2">
              <button className={pill} onClick={() => setCompose(replyTo(m, info?.address ?? '', false))}>Reply</button>
              <button className={pill} onClick={() => setCompose(replyTo(m, info?.address ?? '', true))}>Reply all</button>
              <button className={pill} onClick={() => setCompose({ subject: prefixed('Fwd', m.subject), body: quote(m), carryFrom: m.attachments.length ? m.id : undefined, carriedNames: m.attachments.map((a) => a.filename) })}>Forward</button>
              <button className={pill} onClick={() => act([m.id], m.flagged ? 'unstar' : 'star').then(() => api.get(`/mail/messages/${openId}`).then((r) => setMessages(r.data)))}>{m.flagged ? 'Unstar' : 'Star'}</button>
              <QuickNote label="Add note" link={{ linkType: 'email', linkRef: m.messageId || m.subject }} />
            </div>
          </article>
        ))}
        {composer}
      </div>
    )
  }

  const selectedIds = (threads ?? []).filter((t) => selected.includes(t.id)).flatMap((t) => t.ids)

  return (
    <div className="space-y-3 max-w-3xl">
      {info && !info.configured && <p className="text-sm text-amber-500">The mailbox isn’t configured on this server, so no mail can be fetched or sent.</p>}
      <div className="flex flex-wrap items-center gap-2">
        {Object.entries(FOLDERS).map(([key, label]) => (
          <button key={key} onClick={() => { setFolder(key); setThreads(null) }} className={`px-3 py-1.5 rounded-full text-sm ${folder === key ? 'bg-purple-500 text-white' : 'bg-black/5 dark:bg-white/5'}`}>
            {label}{key !== 'sent' && info?.unread[key] > 0 ? ` (${info.unread[key]})` : ''}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setCompose({})} className="flex items-center gap-2 px-4 py-2 rounded-full text-sm bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white font-medium"><PenSquare size={14} /> Compose</button>
        <button onClick={refresh} disabled={busy} className={pill}><RefreshCw size={12} className={`inline mr-1 ${busy ? 'animate-spin' : ''}`} />Refresh</button>
        <button onClick={() => setStarred((v) => !v)} aria-pressed={starred} className={`${pill} ${starred ? '!bg-purple-500 text-white' : ''}`}>Starred</button>
        <button onClick={() => setEditing(true)} className={pill}>Signature and saved replies</button>
        {info?.pushKey && <button onClick={notifications} className={pill}>Notify me on this device</button>}
      </div>
      <input aria-label="Search mail" className={inputClass} placeholder={`Search ${FOLDERS[folder]}`} value={query} onChange={(e) => setQuery(e.target.value)} />
      {notice && <p role="status" className="text-sm text-amber-500">{notice}</p>}
      {selectedIds.length > 0 && <div className="flex flex-wrap gap-2 items-center"><span className="text-xs">{selected.length} selected</span><button className={pill} onClick={() => act(selectedIds, 'read')}>Mark read</button>{actions(selectedIds)}</div>}

      {!threads && <Loader2 className="animate-spin text-purple-400 mx-auto" />}
      {threads?.length === 0 && <p className="text-sm text-gray-500">No messages.</p>}
      {threads?.map((t) => (
        <div key={t.id} className={`flex items-center gap-3 rounded-2xl border p-3 ${t.seen ? 'border-black/10 dark:border-white/10' : 'border-purple-500/40 bg-purple-500/10'}`}>
          <input type="checkbox" aria-label={`Select ${t.subject}`} className="accent-purple-500" checked={selected.includes(t.id)} onChange={() => setSelected((s) => (s.includes(t.id) ? s.filter((x) => x !== t.id) : [...s, t.id]))} />
          <button onClick={() => open(t)} className="flex-1 min-w-0 text-left">
            <p className="flex items-center gap-2 text-sm">
              <span className={`truncate ${t.seen ? '' : 'font-semibold'}`}>{['sent', 'drafts'].includes(folder) ? `To: ${list(t.to)}` : t.fromName || t.fromEmail}</span>
              {t.ids.length > 1 && <span className="text-xs text-gray-500">{t.ids.length}</span>}
              {t.isWebsite && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-500">Website</span>}
              {t.attachmentCount > 0 && <Paperclip size={12} />}
              <span className="ml-auto text-xs text-gray-500 shrink-0">{new Date(t.sentAt).toLocaleDateString()}</span>
            </p>
            <p className="truncate text-sm">{t.subject || '(no subject)'}</p>
            <p className="truncate text-xs text-gray-500">{t.snippet}</p>
          </button>
          <button aria-label={t.flagged ? 'Unstar' : 'Star'} disabled={busy} onClick={() => act(t.ids, t.flagged ? 'unstar' : 'star')}>
            <Star size={16} className={t.flagged ? 'fill-amber-400 text-amber-400' : 'text-gray-400'} />
          </button>
        </div>
      ))}
      {more && <button className={pill} onClick={() => load(more).catch(fail)}>Older mail</button>}
      {composer}
    </div>
  )
}
