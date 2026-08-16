import { useEffect, useState } from 'react'
import { Loader2, Mail, MailOpen, ChevronDown } from 'lucide-react'
import api from '../api/client'

export default function MessagesInbox() {
  const [messages, setMessages] = useState(null)
  const [error, setError] = useState('')
  const [expandedId, setExpandedId] = useState(null)

  const load = async () => {
    try {
      const res = await api.get('/messages')
      setMessages(res.data)
    } catch {
      setError('Failed to load messages.')
    }
  }

  useEffect(() => {
    load()
  }, [])

  const toggleExpand = async (msg) => {
    const opening = expandedId !== msg.id
    setExpandedId(opening ? msg.id : null)
    if (opening && !msg.isRead) {
      try {
        await api.patch(`/messages/${msg.id}/read`)
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, isRead: true } : m)))
      } catch {
        // non-fatal
      }
    }
  }

  if (error) return <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>
  if (!messages) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 size={24} className="animate-spin text-purple-400" />
      </div>
    )
  }

  if (messages.length === 0) {
    return <p className="text-sm text-gray-500">No messages yet.</p>
  }

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Messages</h2>
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`rounded-2xl border overflow-hidden ${
            msg.isRead
              ? 'bg-gray-50 dark:bg-white/5 border-black/10 dark:border-white/10'
              : 'bg-purple-500/10 border-purple-500/30'
          }`}
        >
          <button onClick={() => toggleExpand(msg)} className="w-full flex items-center gap-3 p-4 text-left">
            {msg.isRead ? <MailOpen size={16} className="text-gray-400 shrink-0" /> : <Mail size={16} className="text-purple-500 dark:text-purple-400 shrink-0" />}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium truncate">{msg.name}</span>
                <span className="text-xs text-gray-500 truncate">{msg.email}</span>
              </div>
              <p className="text-xs text-gray-500">{new Date(msg.createdAt).toLocaleString()}</p>
            </div>
            <ChevronDown size={16} className={`transition-transform shrink-0 ${expandedId === msg.id ? 'rotate-180' : ''}`} />
          </button>
          {expandedId === msg.id && (
            <div className="px-4 pb-4 space-y-3">
              <p className="text-sm whitespace-pre-wrap text-gray-700 dark:text-gray-300">{msg.message}</p>
              <a href={`mailto:${msg.email}`} className="inline-block text-sm text-purple-500 dark:text-purple-400 hover:underline">
                Reply via email
              </a>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
