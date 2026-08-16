import { X, ExternalLink } from 'lucide-react'

// The public site and the CMS are deployed on a domain + subdomain pair
// (e.g. hammadansari.com.np / app.hammadansari.com.np). Derive the public
// site's origin from the CMS's own hostname so this works regardless of
// the exact domain, including local dev (single-origin, unchanged).
function publicSiteOrigin() {
  const { protocol, hostname, port } = window.location
  const publicHost = hostname.replace(/^app\./, '')
  const portSuffix = port ? `:${port}` : ''
  return `${protocol}//${publicHost}${portSuffix}`
}

export default function PreviewPanel({ onClose }) {
  const previewUrl = `${publicSiteOrigin()}/?preview=1`

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/70 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-white dark:bg-gray-900 border-b border-black/10 dark:border-white/10">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">Preview</p>
          <p className="text-xs text-gray-500 truncate">
            Shows your saved drafts as they'll look once published. Live visitors still see the published version.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            className="p-2 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20"
            title="Open in new tab"
          >
            <ExternalLink size={16} />
          </a>
          <button onClick={onClose} className="p-2 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20" title="Close preview">
            <X size={16} />
          </button>
        </div>
      </div>
      <iframe
        src={previewUrl}
        title="Site preview"
        className="flex-1 w-full bg-white"
      />
    </div>
  )
}
