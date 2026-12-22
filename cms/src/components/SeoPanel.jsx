import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import api from '../api/client'
import { useBreadcrumbs } from '../context/BreadcrumbContext'
import { useSessionState } from '../utils/usePersistentState'
import DocEditor from './DocEditor'
import SeoDashboard from './SeoDashboard'

function Health() {
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/seo/health')
      .then((res) => setReport(res.data))
      .catch((err) => setError(err.response?.data?.error ?? 'Could not check the site.'))
  }, [])

  if (error) return <p className="text-sm text-red-500">{error}</p>
  if (!report) return <Loader2 size={24} className="animate-spin text-purple-400 mx-auto" />

  return (
    <div className="space-y-4">
      <p className="text-xs text-gray-500">Checks your saved drafts. Each card shows roughly how the page looks in search results.</p>
      {report.site.map((issue) => (
        <p key={issue} className="text-sm rounded-xl px-4 py-3 bg-amber-500/10 border border-amber-500/30">{issue}</p>
      ))}
      {report.pages.map((page) => (
        <div key={page.path} className="rounded-2xl border border-black/10 dark:border-white/10 p-4 space-y-1">
          <p className="text-xs text-gray-500 break-all">{page.path}</p>
          <p className="text-blue-600 dark:text-blue-400 truncate">{page.title}</p>
          <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{page.description}</p>
          {page.issues.length ? (
            <ul className="list-disc ml-5 pt-2 text-sm text-amber-700 dark:text-amber-400">
              {page.issues.map((issue) => <li key={issue}>{issue}</li>)}
            </ul>
          ) : (
            <p className="pt-2 text-sm text-green-600 dark:text-green-400">No problems found.</p>
          )}
        </div>
      ))}
    </div>
  )
}

export default function SeoPanel() {
  const [view, setView] = useSessionState('cms:seo:tab', 'dashboard')
  const { setCrumbs } = useBreadcrumbs()

  useEffect(() => {
    setCrumbs([{ label: 'SEO' }])
  }, [setCrumbs])

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {[['dashboard', 'Dashboard'], ['health', 'Health check'], ['settings', 'Settings and redirects']].map(([key, label]) => (
          <button key={key} onClick={() => setView(key)} className={`px-4 py-1.5 rounded-full text-sm ${view === key ? 'bg-purple-500 text-white' : 'bg-black/5 dark:bg-white/5'}`}>
            {label}
          </button>
        ))}
      </div>
      {view === 'dashboard' && <SeoDashboard onHealth={() => setView('health')} />}
      {view === 'health' && <Health />}
      {view === 'settings' && <DocEditor docKey="seo" />}
    </div>
  )
}
