// Search and visitor figures from Google, with what needs doing about them.
import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Clock, Loader2, RefreshCw, Upload } from 'lucide-react'
import api from '../api/client'

const card = 'rounded-2xl border border-black/10 dark:border-white/10 p-4 bg-black/[.02] dark:bg-white/[.03]'
const chip = (on) => `px-3 py-1.5 rounded-full text-sm ${on ? 'bg-purple-500 text-white' : 'bg-black/5 dark:bg-white/5'}`
const number = (n) => new Intl.NumberFormat().format(Math.round(n))
const shortDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
const message = (err) => err.response?.data?.error ?? 'Something went wrong.'

// `lowerIsBetter` is for position, where 1 is the top of the results.
function Tile({ label, value, now, before, lowerIsBetter, hint }) {
  let change = null
  if (before) {
    const diff = lowerIsBetter ? before - now : now - before
    if (Math.abs(diff) / before >= 0.005) {
      change = { good: diff > 0, text: lowerIsBetter ? Math.abs(diff).toFixed(1) : `${Math.round((Math.abs(diff) / before) * 100)}%` }
    }
  }
  return (
    <div className={card}>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-2xl font-semibold mt-1">{value}</p>
      <p className={`text-xs mt-1 ${change ? (change.good ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400') : 'text-gray-500'}`}>
        {change ? `${change.good ? '▲ better by' : '▼ worse by'} ${change.text}` : hint}
      </p>
    </div>
  )
}

// One measure per chart, so there is only ever one scale to read.
function Trend({ title, rows, field }) {
  const [hover, setHover] = useState(null)
  const W = 600
  const H = 140
  const values = rows.map((r) => r[field])
  const max = Math.max(1, ...values)
  const x = (i) => (rows.length > 1 ? (i / (rows.length - 1)) * W : W / 2)
  const y = (v) => H - 4 - (v / max) * (H - 12)
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    setHover(Math.max(0, Math.min(rows.length - 1, Math.round(((e.clientX - box.left) / box.width) * (rows.length - 1)))))
  }
  const at = hover === null ? null : rows[hover]

  return (
    <figure className={card}>
      <figcaption className="flex justify-between gap-2 text-sm">
        <span className="font-medium">{title}</span>
        <span className="text-xs text-gray-500">{at ? `${shortDate(at.date)}: ${number(at[field])}` : `highest day ${number(Math.max(0, ...values))}`}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full h-36 mt-2 text-[#2a78d6] dark:text-[#3987e5]" role="img" aria-label={`${title} by day`} onPointerMove={move} onPointerLeave={() => setHover(null)}>
        {[0, 0.5, 1].map((f) => <line key={f} x1="0" x2={W} y1={y(max * f)} y2={y(max * f)} stroke="currentColor" className="text-gray-400" strokeOpacity=".25" vectorEffect="non-scaling-stroke" />)}
        <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {at && <line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
      </svg>
      <div className="flex justify-between text-xs text-gray-500">
        <span>{shortDate(rows[0].date)}</span>
        <span>{shortDate(rows.at(-1).date)}</span>
      </div>
    </figure>
  )
}

function Table({ title, columns, rows, empty }) {
  return (
    <div className={`${card} overflow-x-auto`}>
      <p className="text-sm font-medium mb-2">{title}</p>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">{empty}</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-500">
              {columns.map(([key, label], i) => <th key={key} className={`font-normal pb-1 ${i ? 'text-right pl-3' : 'text-left'}`}>{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-t border-black/5 dark:border-white/5">
                {columns.map(([key, , format], i) => (
                  <td key={key} className={`py-1.5 ${i ? 'text-right pl-3 tabular-nums' : 'break-all'}`}>{format ? format(row[key]) : row[key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function Sources({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <div className={card}>
      <p className="text-sm font-medium mb-2">Where visits come from</p>
      {rows.length === 0 && <p className="text-sm text-gray-500">No visits recorded yet.</p>}
      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.label} className="text-sm">
            <div className="flex justify-between"><span>{row.label}</span><span className="tabular-nums">{number(row.value)}</span></div>
            <div className="h-1.5 mt-1 rounded-full bg-[#2a78d6] dark:bg-[#3987e5]" style={{ width: `${Math.max(2, (row.value / max) * 100)}%` }} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function Indexing() {
  const [result, setResult] = useState(null)
  const load = useCallback((refresh) => {
    setResult(null)
    api
      .get('/seo/indexing', { params: refresh ? { refresh: 1 } : {} })
      .then((res) => setResult(res.data))
      .catch((err) => setResult({ error: message(err) }))
  }, [])
  useEffect(() => load(false), [load])

  const indexed = result?.data?.filter((p) => p.indexed).length
  return (
    <div className={card}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <p className="text-sm font-medium">Pages in Google{result?.data && `: ${indexed} of ${result.data.length}`}</p>
        {result && <button onClick={() => load(true)} className="text-xs underline">Check again</button>}
      </div>
      {!result && <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 size={14} className="animate-spin" /> Asking Google about each page…</p>}
      {result?.error && <p className="text-sm text-red-500">{result.error}</p>}
      <ul>
        {result?.data?.map((page) => (
          <li key={page.url} className="flex items-center gap-2 py-1.5 border-t border-black/5 dark:border-white/5 text-sm">
            {page.indexed ? <CheckCircle2 size={14} className="shrink-0 text-green-600" /> : <Clock size={14} className="shrink-0 text-amber-500" />}
            <span className="flex-1 min-w-0 break-all">{new URL(page.url).pathname}</span>
            <span className="text-xs text-gray-500 text-right">
              {page.indexed ? 'In Google' : page.state}
              {page.crawled && ` · visited ${shortDate(page.crawled.slice(0, 10))}`}
            </span>
          </li>
        ))}
      </ul>
      {result?.data && indexed < result.data.length && (
        <p className="text-xs text-gray-500 mt-2">To speed one up, paste its address into the search bar in Search Console and press Request indexing.</p>
      )}
    </div>
  )
}

function Connect({ onDone }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const upload = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      let key
      try {
        key = JSON.parse(await file.text())
      } catch {
        setError('That file is not JSON.')
        return
      }
      onDone((await api.put('/seo/google', { key })).data)
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }
  const link = (href, text) => <a href={href} target="_blank" rel="noreferrer" className="text-purple-500 underline">{text}</a>

  return (
    <div className={`${card} space-y-3 text-sm`}>
      <p className="font-medium">Connect Google to see search and visitor figures here</p>
      <ol className="list-decimal ml-5 space-y-2">
        <li>In your Google Cloud project, turn on the {link('https://console.cloud.google.com/apis/library/analyticsdata.googleapis.com', 'Analytics Data API')}, {link('https://console.cloud.google.com/apis/library/analyticsadmin.googleapis.com', 'Analytics Admin API')} and {link('https://console.cloud.google.com/apis/library/searchconsole.googleapis.com', 'Search Console API')}.</li>
        <li>Open {link('https://console.cloud.google.com/iam-admin/serviceaccounts', 'Service accounts')}, create one (no roles needed), then under <b>Keys</b> add a new <b>JSON</b> key. A file downloads.</li>
        <li>Copy the service account’s email address. Add it in {link('https://search.google.com/search-console/users', 'Search Console → Users')} with <b>Full</b> permission, and in {link('https://analytics.google.com', 'Analytics → Admin → Property access')} as <b>Viewer</b>.</li>
        <li>Upload the downloaded file here, then delete it from your computer.</li>
      </ol>
      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-600 text-white cursor-pointer">
        {busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Upload key file
        <input type="file" accept="application/json,.json" className="sr-only" onChange={upload} disabled={busy} />
      </label>
      {error && <p role="alert" className="text-red-500">{error}</p>}
      <p className="text-xs text-gray-500">The key can only read figures. It stays on your server and is never shown again.</p>
    </div>
  )
}

function Figures({ email, onDisconnected }) {
  const [days, setDays] = useState(28)
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(
    (refresh) => {
      setReport(null)
      setError('')
      api
        .get('/seo/dashboard', { params: { days, ...(refresh && { refresh: 1 }) } })
        .then((res) => setReport(res.data))
        .catch((err) => setError(message(err)))
    },
    [days]
  )
  useEffect(() => load(false), [load])

  const disconnect = async () => {
    if (!window.confirm('Remove the Google key from the server?')) return
    onDisconnected((await api.delete('/seo/google')).data)
  }

  // A slower, older answer must not replace the range now chosen.
  const current = report?.days === days ? report : null
  const search = current?.search.data
  const visitors = current?.visitors.data

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {[7, 28, 90].map((n) => <button key={n} onClick={() => setDays(n)} className={chip(days === n)}>Last {n} days</button>)}
        <button onClick={() => load(true)} className="flex items-center gap-1 px-3 py-1.5 text-sm"><RefreshCw size={14} /> Refresh</button>
      </div>
      {error && <p className="text-sm text-red-500">{error}</p>}
      {!current && !error && <Loader2 size={24} className="animate-spin text-purple-400 mx-auto" />}
      {[current?.search.error, current?.visitors.error].filter(Boolean).map((text) => (
        <p key={text} className="flex gap-2 text-sm rounded-xl px-4 py-3 bg-amber-500/10 border border-amber-500/30 break-words">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" /> {text}
        </p>
      ))}

      {search && (
        <>
          <p className="text-sm font-semibold">In Google search</p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Tile label="Clicks to your site" value={number(search.totals.clicks)} now={search.totals.clicks} before={search.previous.clicks} hint="People who clicked a result" />
            <Tile label="Times shown" value={number(search.totals.impressions)} now={search.totals.impressions} before={search.previous.impressions} hint="Appearances in results" />
            <Tile label="Click rate" value={`${(search.totals.ctr * 100).toFixed(1)}%`} now={search.totals.ctr} before={search.previous.ctr} hint="Clicks per appearance" />
            <Tile label="Average position" value={search.totals.position?.toFixed(1) ?? '—'} now={search.totals.position} before={search.previous.position} lowerIsBetter hint="1 is the top" />
          </div>
          <div className="grid lg:grid-cols-2 gap-3">
            <Trend title="Clicks" rows={search.daily} field="clicks" />
            <Trend title="Times shown" rows={search.daily} field="impressions" />
          </div>
          <div className="grid lg:grid-cols-2 gap-3">
            {[['Searches that showed you', search.queries], ['Pages shown most', search.pages]].map(([title, rows]) => (
              <Table key={title} title={title} rows={rows} empty="Nothing yet for this period." columns={[['label', title.startsWith('Pages') ? 'Page' : 'Search'], ['clicks', 'Clicks', number], ['impressions', 'Shown', number], ['position', 'Position', (p) => p.toFixed(1)]]} />
            ))}
          </div>
          <p className="text-xs text-gray-500">
            Google’s search figures run two to three days behind.{' '}
            {search.sitemaps.length === 0 ? 'No sitemap has been submitted.' : search.sitemaps.map((s) => `Sitemap ${s.read ? `read ${shortDate(s.read.slice(0, 10))}` : 'not read yet'}${s.errors ? `, ${s.errors} errors` : ''}`).join('; ')}
          </p>
        </>
      )}

      {visitors && (
        <>
          <p className="text-sm font-semibold pt-2">On your website</p>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <Tile label="Visitors" value={number(visitors.totals.visitors)} now={visitors.totals.visitors} before={visitors.previous.visitors} hint="Different people" />
            <Tile label="Visits" value={number(visitors.totals.sessions)} now={visitors.totals.sessions} before={visitors.previous.sessions} hint="Sessions" />
            <Tile label="Pages viewed" value={number(visitors.totals.views)} now={visitors.totals.views} before={visitors.previous.views} hint="All page views" />
          </div>
          <Trend title="Visitors" rows={visitors.daily} field="visitors" />
          <div className="grid lg:grid-cols-2 gap-3">
            <Sources rows={visitors.sources} />
            <Table title="Most viewed pages" rows={visitors.pages} empty="No views recorded yet." columns={[['label', 'Page'], ['value', 'Views', number]]} />
          </div>
        </>
      )}

      {current && <Indexing />}
      <p className="text-xs text-gray-500 break-all">
        Connected as {email}. <button onClick={disconnect} className="underline">Disconnect</button>
      </p>
    </div>
  )
}

// Works without Google too: it is the site's own check.
function HealthSummary({ onOpen }) {
  const [report, setReport] = useState(null)
  useEffect(() => {
    api.get('/seo/health').then((res) => setReport(res.data)).catch(() => {})
  }, [])
  if (!report) return null
  const flagged = report.pages.filter((p) => p.issues.length).length
  const problems = flagged + report.site.length
  return (
    <button onClick={onOpen} className={`${card} w-full flex items-center gap-3 text-left text-sm`}>
      {problems ? <AlertTriangle size={18} className="shrink-0 text-amber-500" /> : <CheckCircle2 size={18} className="shrink-0 text-green-600" />}
      <span className="flex-1">
        {problems
          ? `${flagged} of ${report.pages.length} pages have something to improve${report.site.length ? `, plus ${report.site.length} site-wide` : ''}.`
          : `All ${report.pages.length} pages pass the health check.`}
      </span>
      <span className="underline">Open health check</span>
    </button>
  )
}

export default function SeoDashboard({ onHealth }) {
  const [google, setGoogle] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api.get('/seo/google').then((res) => setGoogle(res.data)).catch((err) => setError(message(err)))
  }, [])

  return (
    <div className="space-y-4">
      <HealthSummary onOpen={onHealth} />
      {error && <p className="text-sm text-red-500">{error}</p>}
      {!google && !error && <Loader2 size={24} className="animate-spin text-purple-400 mx-auto" />}
      {google && (google.email ? <Figures email={google.email} onDisconnected={setGoogle} /> : <Connect onDone={setGoogle} />)}
    </div>
  )
}
