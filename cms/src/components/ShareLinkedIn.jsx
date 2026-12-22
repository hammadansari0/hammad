// One-click sharing of published posts. LinkedIn's own share window does the
// posting, so there is no app, token or company page to look after.
import { useState } from 'react'
import { Share2 } from 'lucide-react'

// The CMS lives on app.<the site>.
const siteUrl = window.location.origin.replace('//app.', '//')

const hashtag = (tag) => `#${tag.replace(/[^A-Za-z0-9]+/g, '')}`

export default function ShareLinkedIn({ posts, unpublished }) {
  const [note, setNote] = useState('')
  const live = posts.filter((p) => p.slug && !p.hidden)

  const share = (post) => {
    const text = [post.title, post.summary, (post.tags ?? []).map(hashtag).join(' ')].filter(Boolean).join('\n\n')
    navigator.clipboard?.writeText(text).then(
      () => setNote('Text copied. In the LinkedIn window press Ctrl+V, edit it if you like, then Post.'),
      () => setNote('Write a line in the LinkedIn window, then Post.')
    )
    const url = `${siteUrl}/blog/${post.slug}/`
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer')
  }

  if (!live.length) return null
  return (
    <section className="rounded-2xl border border-black/10 dark:border-white/10 p-4 space-y-2">
      <p className="text-sm font-medium">Share a post on LinkedIn</p>
      {unpublished && <p className="text-xs text-amber-600 dark:text-amber-400">Publish your changes first, so LinkedIn can read the new page.</p>}
      <ul>
        {live.map((post) => (
          <li key={post.slug} className="flex items-center gap-3 py-1.5 border-t border-black/5 dark:border-white/5 text-sm">
            <span className="flex-1 min-w-0 truncate">{post.title}</span>
            <button type="button" disabled={unpublished} onClick={() => share(post)} aria-label={`Share ${post.title} on LinkedIn`} className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-[#0a66c2] text-white disabled:opacity-40">
              <Share2 size={12} /> Share on LinkedIn
            </button>
          </li>
        ))}
      </ul>
      {note && <p role="status" className="text-xs text-gray-500">{note}</p>}
    </section>
  )
}
