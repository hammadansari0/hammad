import { useEffect, useState } from 'react'
import { Loader2, Mail, MailOpen, PenSquare, Reply, Paperclip } from 'lucide-react'
import api from '../api/client'
import { useBreadcrumbs } from '../context/BreadcrumbContext'
import { useSessionState } from '../utils/usePersistentState'
import ComposeModal from './ComposeModal'

function formatSize(bytes) {
  if (!bytes && bytes !== 0) return ''
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
  if (bytes >= 1024) return `${Math.round(bytes / 1024)}KB`
  return `${bytes}B`
}

function AttachmentChips({ replyId, attachments }) {
  if (!attachments?.length) return null
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {attachments.map((a, i) => {
        const downloadable = replyId != null && a.storedName
        const Tag = downloadable ? 'a' : 'span'
        return (
          <Tag
            key={i}
            {...(downloadable
              ? { href: `/api/cms/attachments/${replyId}/${a.storedName}`, download: a.filename, target: '_blank', rel: 'noreferrer' }
              : {})}
            className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/10 text-gray-500 dark:text-gray-400 ${
              downloadable ? 'hover:bg-black/10 dark:hover:bg-white/20 hover:text-gray-700 dark:hover:text-gray-200' : ''
            }`}
          >
            <Paperclip size={11} />
            {a.filename}
            {a.size != null && <span className="text-gray-400 dark:text-gray-500">· {formatSize(a.size)}</span>}
          </Tag>
        )
      })}
    </div>
  )
}

// Inbound mail is prone to carrying its full quoted history along even
// after the server-side parser (email-reply-parser) runs — mail clients
// that hard-wrap the "On ... wrote:" header across two lines defeat its
// single-line boundary match. This is a display-time safety net so both
// newly-ingested and already-stored raw-quoted bodies render clean.
function stripQuoted(text) {
  if (!text) return text
  const normalized = String(text).replace(/\r\n/g, '\n')
  const unwrapped = normalized.replace(/^(On\b[^\n]{0,300})\n([^\n]{0,200}\bwrote:\s*)$/gm, '$1 $2')
  const boundary = unwrapped.search(/^[ \t]*(On .{0,300}\bwrote:|-{2,}\s*Original Message\s*-{2,}|From:\s*.+\n[ \t]*Sent:\s*)/im)
  const cut = boundary > 0 ? unwrapped.slice(0, boundary) : unwrapped
  const lines = cut.split('\n')
  while (lines.length && /^\s*>/.test(lines[lines.length - 1])) lines.pop()
  const cleaned = lines.join('\n').trim()
  return cleaned || normalized.trim()
}

function MessageBubble({ align = 'left', who, meta, time, subject, body, attachments, replyId, unreadDot }) {
  const isRight = align === 'right'
  return (
    <div
      className={`rounded-2xl border p-4 ${
        isRight
          ? 'bg-purple-500/5 border-purple-500/20 ml-4 sm:ml-8'
          : 'bg-sky-500/5 border-sky-500/20 mr-4 sm:mr-8'
      }`}
    >
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div className="min-w-0">
          <span className="text-sm font-medium flex items-center gap-1.5 text-gray-700 dark:text-gray-200">
            {unreadDot && <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />}
            {who}
          </span>
          {meta && <p className="text-xs text-gray-500 mt-0.5">{meta}</p>}
        </div>
        <span className="text-xs text-gray-500 shrink-0">{time}</span>
      </div>
      {subject && <p className="text-sm font-semibold mt-2 break-words">{subject}</p>}
      <p className="text-sm whitespace-pre-wrap break-words text-gray-700 dark:text-gray-300 mt-1.5">{body}</p>
      <AttachmentChips replyId={replyId} attachments={attachments} />
    </div>
  )
}

function ReplyBubble({ reply }) {
  const inbound = reply.direction === 'inbound'
  return (
    <MessageBubble
      align={inbound ? 'left' : 'right'}
      who={inbound ? `Reply from ${reply.fromEmail ?? 'recipient'}` : `Re: ${reply.subject}`}
      time={new Date(reply.createdAt).toLocaleString()}
      body={stripQuoted(reply.body)}
      attachments={reply.attachments}
      replyId={reply.id}
      unreadDot={inbound && !reply.isRead}
    />
  )
}

export default function MessagesInbox() {
  const [tab, setTab] = useSessionState('cms:messages:tab', 'inbox')
  const [messages, setMessages] = useState(null)
  const [sent, setSent] = useState(null)
  const [error, setError] = useState('')
  // Only { kind, id } is persisted — the full detail (data) is refetched on
  // restore so it can't go stale (read status, new replies, etc).
  const [detailRef, setDetailRef] = useSessionState('cms:messages:detailRef', null)
  const [detail, setDetail] = useState(null) // { kind: 'inbox', data } | { kind: 'sent', data }
  const [composeMode, setComposeMode] = useState(null) // null | 'compose' | 'reply'
  const { setCrumbs } = useBreadcrumbs()

  const closeDetail = () => {
    setDetail(null)
    setDetailRef(null)
  }

  useEffect(() => {
    if (detail) {
      const name = detail.kind === 'inbox' ? detail.data.name : detail.data.toEmail
      setCrumbs([{ label: 'Messages', onClick: closeDetail }, { label: name }])
    } else {
      setCrumbs([{ label: 'Messages' }])
    }
  }, [detail])

  useEffect(() => {
    if (!detailRef || detail) return
    const path = detailRef.kind === 'inbox' ? `/messages/${detailRef.id}` : `/emails/sent/${detailRef.id}`
    api
      .get(path)
      .then((res) => {
        setDetail({ kind: detailRef.kind, data: res.data })
        if (detailRef.kind === 'inbox' && !res.data.isRead) {
          api.patch(`/messages/${detailRef.id}/read`).catch(() => {})
        }
      })
      .catch(() => setDetailRef(null))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailRef])

  const loadInbox = async () => {
    try {
      const res = await api.get('/messages')
      setMessages(res.data)
    } catch {
      setError('Failed to load messages.')
    }
  }

  const loadSent = async () => {
    try {
      const res = await api.get('/emails/sent')
      setSent(res.data)
    } catch {
      setError('Failed to load sent emails.')
    }
  }

  useEffect(() => {
    loadInbox()
    loadSent()
  }, [])

  const openMessage = async (msg) => {
    try {
      const res = await api.get(`/messages/${msg.id}`)
      setDetail({ kind: 'inbox', data: res.data })
      setDetailRef({ kind: 'inbox', id: msg.id })
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, isRead: true } : m)))
      if (!msg.isRead) {
        api.patch(`/messages/${msg.id}/read`).catch(() => {})
      }
    } catch {
      setError('Failed to load message.')
    }
  }

  const openSent = async (item) => {
    try {
      const res = await api.get(`/emails/sent/${item.id}`)
      setDetail({ kind: 'sent', data: res.data })
      setDetailRef({ kind: 'sent', id: item.id })
      setSent((prev) => prev.map((s) => (s.id === item.id ? { ...s, hasUnreadReply: false } : s)))
    } catch {
      setError('Failed to load sent email.')
    }
  }

  const handleReplySent = (reply) => {
    setDetail((prev) => (prev ? { ...prev, data: { ...prev.data, replies: [...(prev.data.replies ?? []), reply] } } : prev))
    setComposeMode(null)
  }

  const handleComposeSent = (record) => {
    setSent((prev) => [record, ...(prev ?? [])])
    setComposeMode(null)
  }

  if (error) return <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>

  // ---- Detail view ----
  if (detail) {
    const { kind, data } = detail
    return (
      <div className="space-y-4">
        {kind === 'inbox' ? (
          <div className="space-y-3">
            <div className="pb-3 border-b border-black/10 dark:border-white/10">
              <p className="font-semibold text-base">{data.name}</p>
              <p className="text-xs text-gray-500">{data.email}</p>
            </div>

            <MessageBubble
              align="left"
              who="Message"
              time={new Date(data.createdAt).toLocaleString()}
              body={data.message}
            />

            {(data.replies ?? []).map((r) => (
              <ReplyBubble key={r.id} reply={r} />
            ))}

            <button
              onClick={() => setComposeMode('reply')}
              className="flex items-center gap-2 text-sm px-4 py-2 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white font-medium"
            >
              <Reply size={14} />
              Reply
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="pb-3 border-b border-black/10 dark:border-white/10">
              <p className="font-semibold text-base">{data.toEmail}</p>
              <p className="text-xs text-gray-500">To</p>
            </div>

            <MessageBubble
              align="right"
              who="You"
              subject={data.subject}
              time={new Date(data.createdAt).toLocaleString()}
              body={data.body}
              attachments={data.attachments}
              replyId={data.id}
            />

            {(data.replies ?? []).map((r) => (
              <ReplyBubble key={r.id} reply={r} />
            ))}

            <button
              onClick={() => setComposeMode('reply')}
              className="flex items-center gap-2 text-sm px-4 py-2 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white font-medium"
            >
              <Reply size={14} />
              Reply
            </button>
          </div>
        )}

        {composeMode === 'reply' && kind === 'inbox' && (
          <ComposeModal
            title={`Reply to ${data.name}`}
            to={data.email}
            toReadOnly
            subject={`Re: Message from ${data.name}`}
            onClose={() => setComposeMode(null)}
            onSend={(formData) => api.post(`/messages/${data.id}/reply`, formData).then((r) => r.data)}
            onSent={handleReplySent}
          />
        )}

        {composeMode === 'reply' && kind === 'sent' && (
          <ComposeModal
            title={`Reply to ${data.toEmail}`}
            to={data.toEmail}
            toReadOnly
            subject={`Re: ${data.subject}`}
            onClose={() => setComposeMode(null)}
            onSend={(formData) => api.post(`/emails/sent/${data.id}/reply`, formData).then((r) => r.data)}
            onSent={handleReplySent}
          />
        )}
      </div>
    )
  }

  // ---- List view ----
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex gap-1 rounded-full bg-black/5 dark:bg-white/5 p-1 w-fit">
          {['inbox', 'sent'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-full text-sm capitalize transition-colors ${
                tab === t ? 'bg-white dark:bg-white/15 shadow-sm' : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <button
          onClick={() => setComposeMode('compose')}
          className="flex items-center gap-2 text-sm px-4 py-2 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white font-medium"
        >
          <PenSquare size={14} />
          Send Email
        </button>
      </div>

      {tab === 'inbox' && (
        !messages ? (
          <div className="flex justify-center py-12">
            <Loader2 size={24} className="animate-spin text-purple-400" />
          </div>
        ) : messages.length === 0 ? (
          <p className="text-sm text-gray-500">No messages yet.</p>
        ) : (
          <div className="space-y-2">
            {messages.map((msg) => (
              <button
                key={msg.id}
                onClick={() => openMessage(msg)}
                className={`w-full flex items-center gap-3 p-4 rounded-2xl border text-left transition-colors ${
                  msg.isRead && !msg.hasUnreadReply
                    ? 'bg-gray-50 dark:bg-white/5 border-black/10 dark:border-white/10'
                    : 'bg-purple-500/10 border-purple-500/30'
                }`}
              >
                {msg.isRead && !msg.hasUnreadReply ? <MailOpen size={16} className="text-gray-400 shrink-0" /> : <Mail size={16} className="text-purple-500 dark:text-purple-400 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium truncate">{msg.name}</span>
                    <span className="text-xs text-gray-500 truncate">{msg.email}</span>
                    {msg.hasUnreadReply && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sky-500/20 text-sky-500 dark:text-sky-400 font-medium">new reply</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 truncate">{msg.message}</p>
                </div>
                <span className="text-xs text-gray-500 shrink-0">{new Date(msg.createdAt).toLocaleDateString()}</span>
              </button>
            ))}
          </div>
        )
      )}

      {tab === 'sent' && (
        !sent ? (
          <div className="flex justify-center py-12">
            <Loader2 size={24} className="animate-spin text-purple-400" />
          </div>
        ) : sent.length === 0 ? (
          <p className="text-sm text-gray-500">No sent emails yet.</p>
        ) : (
          <div className="space-y-2">
            {sent.map((item) => (
              <button
                key={item.id}
                onClick={() => openSent(item)}
                className={`w-full flex items-center gap-3 p-4 rounded-2xl border text-left transition-colors ${
                  item.hasUnreadReply
                    ? 'bg-sky-500/10 border-sky-500/30'
                    : 'bg-gray-50 dark:bg-white/5 border-black/10 dark:border-white/10'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium truncate">{item.subject}</span>
                    <span className="text-xs text-gray-500 truncate">to {item.toEmail}</span>
                    {item.hasUnreadReply && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sky-500/20 text-sky-500 dark:text-sky-400 font-medium">new reply</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 truncate">{item.body}</p>
                </div>
                <span className="text-xs text-gray-500 shrink-0">{new Date(item.createdAt).toLocaleDateString()}</span>
              </button>
            ))}
          </div>
        )
      )}

      {composeMode === 'compose' && (
        <ComposeModal
          title="New Email"
          onClose={() => setComposeMode(null)}
          onSend={(formData) => api.post('/emails/send', formData).then((r) => r.data)}
          onSent={handleComposeSent}
        />
      )}
    </div>
  )
}
