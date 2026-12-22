// One-click sharing of a published post. LinkedIn's own share window does the
// posting, so there is no app, token or company page to look after.
import { useState } from 'react'
import { Share2 } from 'lucide-react'

// The CMS lives on app.<the site>.
const siteUrl = window.location.origin.replace('//app.', '//')

const hashtag = (tag) => `#${tag.replace(/[^A-Za-z0-9]+/g, '')}`

export default function ShareLinkedIn({ post, unpublished }) {
  const [note, setNote] = useState('')
  if (!post.slug || post.hidden) return null

  const share = () => {
    const text = [post.title, post.summary, (post.tags ?? []).map(hashtag).join(' ')].filter(Boolean).join('\n\n')
    navigator.clipboard?.writeText(text).then(
      () => setNote('Text copied: press Ctrl+V in LinkedIn.'),
      () => setNote('Write a line in LinkedIn, then Post.')
    )
    const url = `${siteUrl}/blog/${post.slug}/`
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <span className="flex flex-wrap items-center justify-end gap-2">
      {note && <span role="status" className="text-xs text-gray-500">{note}</span>}
      <button type="button" disabled={unpublished} onClick={share} title={unpublished ? 'Publish your changes first' : undefined} aria-label={`Share ${post.title} on LinkedIn`} className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-[#0a66c2] text-white disabled:opacity-40">
        <Share2 size={12} /> Share on LinkedIn
      </button>
    </span>
  )
}
