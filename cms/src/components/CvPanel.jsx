import { useEffect, useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import api from '../api/client'
import { useBreadcrumbs } from '../context/BreadcrumbContext'
import { inputClass, labelClass, textareaClass } from './editors/formStyles'

const BLANK = { id: null, name: 'General', isPublic: false, settings: { headline: '', summary: '', includePhone: true, excluded: [], projects: null } }
const button = 'px-4 py-2 rounded-full text-sm bg-black/5 dark:bg-white/10 disabled:opacity-50'
const LINE = {
  name: 'text-2xl font-bold', headline: '', contact: 'text-xs', heading: 'uppercase font-bold pt-3 border-b border-gray-300',
  entry: 'font-semibold pt-2', dates: 'italic text-xs', text: '', bullet: "pl-4 before:content-['•_']",
}

export default function CvPanel() {
  const [options, setOptions] = useState(null)
  const [versions, setVersions] = useState([])
  const [draft, setDraft] = useState(BLANK)
  const [dirty, setDirty] = useState(false)
  const [job, setJob] = useState('')
  const [check, setCheck] = useState(null)
  const [error, setError] = useState('')
  const { setCrumbs } = useBreadcrumbs()

  useEffect(() => {
    setCrumbs([{ label: 'CV' }])
    api
      .get('/cv')
      .then((res) => {
        setOptions(res.data.options)
        setVersions(res.data.versions)
        if (res.data.versions[0]) setDraft(res.data.versions[0])
      })
      .catch(() => setError('Failed to load the CV builder.'))
  }, [setCrumbs])

  // Re-check shortly after the last change.
  const { settings } = draft
  useEffect(() => {
    if (!options) return
    const timer = setTimeout(() => {
      api
        .post('/cv/check', { settings, jobDescription: job })
        .then((res) => setCheck(res.data))
        .catch(() => setError('Could not build the CV.'))
    }, 500)
    return () => clearTimeout(timer)
  }, [options, settings, job])

  if (!options) return error ? <p className="text-sm text-red-500">{error}</p> : <Loader2 className="animate-spin text-purple-400 mx-auto" />

  const change = (patch) => {
    setDraft((d) => ({ ...d, ...patch }))
    setDirty(true)
  }
  const set = (patch) => change({ settings: { ...draft.settings, ...patch } })

  const save = async () => {
    setError('')
    try {
      const res = draft.id ? await api.put(`/cv/${draft.id}`, draft) : await api.post('/cv', draft)
      setDraft(res.data)
      setDirty(false)
      setVersions((list) => [...list.filter((v) => v.id !== res.data.id).map((v) => (res.data.isPublic ? { ...v, isPublic: false } : v)), res.data].sort((a, b) => a.id - b.id))
    } catch (err) {
      setError(err.response?.data?.error ?? 'Failed to save.')
    }
  }

  const remove = async () => {
    if (!window.confirm(`Delete the "${draft.name}" version?`)) return
    await api.delete(`/cv/${draft.id}`)
    const left = versions.filter((v) => v.id !== draft.id)
    setVersions(left)
    setDraft(left[0] ?? BLANK)
    setDirty(false)
  }

  const excluded = new Set(draft.settings.excluded)
  const toggleExcluded = (key) => set({ excluded: excluded.has(key) ? draft.settings.excluded.filter((k) => k !== key) : [...draft.settings.excluded, key] })

  // Until the first tick, mirror what the server picks by default.
  const defaults = options.projects.some((p) => p.featured) ? options.projects.filter((p) => p.featured) : options.projects.slice(0, 4)
  const projects = draft.settings.projects ?? defaults.map((p) => p.key)
  const toggleProject = (key) => set({ projects: projects.includes(key) ? projects.filter((k) => k !== key) : [...projects, key] })

  const group = (title, items, checked, toggle) =>
    items.length > 0 && (
      <fieldset className="space-y-1">
        <legend className={labelClass}>{title}</legend>
        {items.map((item) => (
          <label key={item.key} className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 accent-purple-500" checked={checked(item.key)} onChange={() => toggle(item.key)} />
            {item.label}
          </label>
        ))}
      </fieldset>
    )

  return (
    <div className="grid gap-6 xl:grid-cols-2 items-start">
      <div className="space-y-5 min-w-0">
      <div className="flex flex-wrap gap-2">
        {versions.map((v) => (
          <button key={v.id} onClick={() => { setDraft(v); setDirty(false) }} className={`px-4 py-1.5 rounded-full text-sm ${v.id === draft.id ? 'bg-purple-500 text-white' : 'bg-black/5 dark:bg-white/5'}`}>
            {v.name}
          </button>
        ))}
        <button onClick={() => { setDraft({ ...BLANK, name: 'New version' }); setDirty(true) }} className={button}>+ New version</button>
      </div>

      <label className="block"><span className={labelClass}>Version name</span>
        <input className={inputClass} value={draft.name} onChange={(e) => change({ name: e.target.value })} />
      </label>
      <label className="block"><span className={labelClass}>Headline (empty = profile headline)</span>
        <input className={inputClass} value={draft.settings.headline} onChange={(e) => set({ headline: e.target.value })} />
      </label>
      <label className="block"><span className={labelClass}>Summary (empty = profile summary)</span>
        <textarea rows={4} className={textareaClass} value={draft.settings.summary} onChange={(e) => set({ summary: e.target.value })} />
      </label>

      {group('Experience', options.experience, (k) => !excluded.has(k), toggleExcluded)}
      {group('Projects', options.projects, (k) => projects.includes(k), toggleProject)}
      {group('Education', options.education, (k) => !excluded.has(k), toggleExcluded)}
      {group('Skill groups', options.skills, (k) => !excluded.has(k), toggleExcluded)}

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-purple-500" checked={draft.settings.includePhone} onChange={(e) => set({ includePhone: e.target.checked })} />
        Include phone number in my downloads
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-purple-500" checked={draft.isPublic} onChange={(e) => change({ isPublic: e.target.checked })} />
        Offer this version as “Download CV” on the website (never includes phone or location; applies at next publish)
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={save} disabled={!dirty && draft.id} className="px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white text-sm font-medium disabled:opacity-50">
          Save version
        </button>
        {draft.id && !dirty && ['pdf', 'docx'].map((format) => (
          <a key={format} href={`/api/cms/cv/${draft.id}/download.${format}`} className={`${button} inline-flex items-center gap-2`}>
            <Download size={14} /> {format.toUpperCase()}
          </a>
        ))}
        {draft.id && <button onClick={remove} className="text-sm text-red-500">Delete version</button>}
        {(dirty || !draft.id) && <span className="text-xs text-gray-500">Save to download</span>}
        {error && <span role="alert" className="text-sm text-red-500">{error}</span>}
      </div>

      <label className="block"><span className={labelClass}>Paste a job description to see which of its words your CV lacks</span>
        <textarea rows={4} className={textareaClass} value={job} onChange={(e) => setJob(e.target.value)} />
      </label>
      {check?.missing.length > 0 && (
        <p className="text-sm">Not in your CV: {check.missing.join(', ')}. Add only what is true of you.</p>
      )}

      </div>

      {check && (
        <div className="min-w-0">
          <p className={`text-sm mb-2 ${check.pages > 2 ? 'text-amber-500' : 'text-gray-500'}`}>
            {check.pages} page{check.pages === 1 ? '' : 's'}{check.pages > 2 ? '. Aim for one or two.' : ''}
          </p>
          <div className="bg-white text-gray-900 rounded-xl border border-gray-300 p-6 text-sm space-y-1">
            {check.lines.map((line, i) => <p key={i} className={LINE[line.kind]}>{line.text}</p>)}
          </div>
        </div>
      )}
    </div>
  )
}
