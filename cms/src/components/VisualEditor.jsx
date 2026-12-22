// The Pages screen. The server renders the unsaved content with the real site
// templates; this component makes that copy clickable.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, Briefcase, Copy, Eye, EyeOff, FileText, FolderOpen, GraduationCap, HelpCircle, Image, Loader2, Monitor, Newspaper, Plus, Rocket, Send, Smartphone, Trash2, User, Award } from 'lucide-react'
import api from '../api/client'
import FieldForm from './FieldForm'
import { BLOCK_FIELDS, DOCS } from '../content/fields'
import { inputClass } from './editors/formStyles'

// Shared content each section shows, editable from that section as well.
const SOURCES = {
  hero: ['profile'],
  about: ['profile', 'skills'],
  experience: ['experience'],
  education: ['education'],
  certifications: ['certifications'],
  projects: ['projects'],
  blog: ['blog'],
}
const BLOCK_TYPES = BLOCK_FIELDS[0].options
const typeName = (type) => BLOCK_TYPES.find(([v]) => v === type)?.[1] ?? type
const TYPE_INFO = {
  hero: [User, 'Big opening with your name and photo'],
  about: [FileText, 'Your summary and skill list'],
  experience: [Briefcase, 'Your roles, newest first'],
  education: [GraduationCap, 'Schools and degrees'],
  certifications: [Award, 'Certificates you hold'],
  projects: [FolderOpen, 'Cards for your projects'],
  contact: [Send, 'A form visitors can write to you with'],
  faq: [HelpCircle, 'Good for search and AI answers'],
  text: [Image, 'Your own words, with a picture'],
  blog: [Newspaper, 'Cards for your articles'],
}
const PAGE_FIELDS = DOCS.pages.fields[0].fields.filter((f) => f.type !== 'list')
const BASIC_KEYS = ['title', 'slug', 'visible', 'inFooter', 'unlisted']
// Values that are settings rather than words on the page.
const NOT_TEXT = ['type', 'id', 'slug', 'platform', 'ctaHref']

const EDITOR_CSS = `
  [style*="opacity:0"] { opacity: 1 !important; transform: none !important; }
  main > div { position: relative; cursor: pointer; outline: 2px dashed transparent; outline-offset: -2px; min-height: 3rem; }
  main > div:hover { outline-color: rgba(168, 85, 247, .6); }
  main > div[data-selected] { outline: 3px solid #a855f7; }
  .fixed.bottom-0.inset-x-0 { display: none; }
  [contenteditable] { cursor: text; white-space: pre-wrap; }
  [contenteditable]:hover, [contenteditable]:focus { outline: 2px solid #ec4899; outline-offset: 2px; }
  .ed-bar, .ed-add { position: absolute; z-index: 60; display: flex; align-items: center; gap: 2px; border-radius: 999px; background: #111827; color: #fff; font: 500 12px/1 system-ui, sans-serif; box-shadow: 0 6px 20px rgba(0,0,0,.35); }
  .ed-bar { top: 88px; right: 12px; padding: 4px 4px 4px 12px; }
  main > div:not(:first-child) .ed-bar { top: 8px; }
  .ed-add { bottom: 8px; left: 50%; transform: translateX(-50%); background: #7c3aed; padding: 4px; }
  .ed-bar span { margin-right: 6px; white-space: nowrap; }
  .ed-bar button, .ed-add button { border: 0; border-radius: 999px; background: transparent; color: inherit; font: inherit; padding: 7px 10px; cursor: pointer; white-space: nowrap; }
  .ed-bar button:hover, .ed-add button:hover { background: rgba(255,255,255,.18); }
  .ed-bar button:disabled { opacity: .35; cursor: default; }
`

const setIn = (target, [key, ...rest], value) => {
  const copy = Array.isArray(target) ? [...target] : { ...target }
  copy[key] = rest.length ? setIn(copy[key], rest, value) : value
  return copy
}

const swapped = (list, a, b) => {
  const copy = [...list]
  ;[copy[a], copy[b]] = [copy[b], copy[a]]
  return copy
}

// Every non-empty string under `value`, with where it lives.
function strings(value, path, found) {
  if (typeof value === 'string') {
    if (value.trim()) found.push({ path, value: value.trim() })
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (!NOT_TEXT.includes(key)) strings(child, [...path, Array.isArray(value) ? Number(key) : key], found)
    }
  }
  return found
}

// Turns the text on a section into type-over fields by matching it to the content.
function makeEditable(frameDoc, element, candidates, onText, onDone) {
  const walker = frameDoc.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  const used = new Set()
  for (const node of nodes) {
    const text = node.textContent.trim()
    const match = text && candidates.find((c) => !used.has(c) && c.value === text)
    if (!match) continue
    used.add(match)
    const span = frameDoc.createElement('span')
    span.setAttribute('contenteditable', 'plaintext-only')
    span.textContent = node.textContent
    node.replaceWith(span)
    span.addEventListener('input', () => onText(match.path, span.textContent))
    span.addEventListener('blur', onDone)
  }
}

const tool = 'flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 disabled:opacity-30'
const primary = 'flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white text-sm font-medium disabled:opacity-50'
const card = 'rounded-xl border border-black/10 dark:border-white/10'

export default function VisualEditor({ onClose }) {
  const [docs, setDocs] = useState(null)
  const [dirty, setDirty] = useState([])
  const [hasDraft, setHasDraft] = useState(false)
  const [pageIndex, setPageIndex] = useState(0)
  const [selected, setSelected] = useState(null)
  const [tab, setTab] = useState('sections')
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState(null) // null = not naming a page
  const [version, setVersion] = useState(0) // bumps when the canvas must be redrawn
  const [html, setHtml] = useState('')
  const [mobile, setMobile] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const frame = useRef(null)
  const scroll = useRef(0)
  const actions = useRef({})
  const reveal = useRef(false) // scroll to the section that was just added or moved
  const latest = useRef()
  latest.current = { docs, pageIndex, selected }

  const load = useCallback(
    () =>
      api
        .get('/content')
        .then((res) => {
          setDocs(Object.fromEntries(Object.entries(res.data).map(([key, doc]) => [key, doc.data])))
          setHasDraft(Object.values(res.data).some((doc) => doc.hasDraft))
          setVersion((v) => v + 1)
        })
        .catch(() => setMessage('Failed to load content.')),
    []
  )
  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!dirty.length) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const page = docs?.pages.items[pageIndex]
  const block = page?.blocks[selected]

  const change = useCallback((key, path, value, redraw = true) => {
    setDocs((d) => ({ ...d, [key]: path.length ? setIn(d[key], path, value) : value }))
    setDirty((keys) => (keys.includes(key) ? keys : [...keys, key]))
    setMessage('')
    if (redraw) setVersion((v) => v + 1)
  }, [])

  const pick = (index) => {
    setSelected(index)
    setTab('sections')
    setAdding(false)
    if (index !== null) frame.current?.contentDocument?.querySelector(`main > div[data-block="${index}"]`)?.scrollIntoView({ block: 'nearest' })
  }

  const setBlocks = (blocks, select) => {
    reveal.current = true
    change('pages', ['items', pageIndex, 'blocks'], blocks)
    setSelected(select)
  }
  const addBlock = (type) => {
    const at = selected === null ? page.blocks.length : selected + 1
    const fresh = { type, heading: type === 'hero' ? '' : typeName(type), body: type === 'text' ? 'Click here to write.' : '', items: [] }
    setBlocks([...page.blocks.slice(0, at), fresh, ...page.blocks.slice(at)], at)
    setAdding(false)
  }
  const moveBlock = (index, step) => {
    if (index + step >= 0 && index + step < page.blocks.length) setBlocks(swapped(page.blocks, index, index + step), index + step)
  }
  const copyBlock = (index) => setBlocks([...page.blocks.slice(0, index + 1), structuredClone(page.blocks[index]), ...page.blocks.slice(index + 1)], index + 1)
  const toggleBlock = (index) => change('pages', ['items', pageIndex, 'blocks', index, 'hidden'], !page.blocks[index].hidden)
  const removeBlock = (index) => window.confirm('Delete this section?') && setBlocks(page.blocks.filter((_, i) => i !== index), null)
  // The toolbar on the page lives in the frame, so it calls through a ref.
  actions.current = {
    up: (i) => moveBlock(i, -1),
    down: (i) => moveBlock(i, 1),
    copy: copyBlock,
    hide: toggleBlock,
    delete: removeBlock,
    add: () => {
      setTab('sections')
      setAdding(true)
    },
  }

  // Redraw shortly after the last change, from content that isn't saved yet.
  const loaded = Boolean(docs)
  useEffect(() => {
    if (!loaded) return
    let stale = false
    const timer = setTimeout(async () => {
      const { docs, pageIndex } = latest.current
      try {
        const changed = Object.fromEntries(dirty.map((key) => [key, docs[key]]))
        const res = await api.post('/preview-draft', { docs: changed, pageIndex })
        if (stale) return
        scroll.current = frame.current?.contentWindow?.scrollY ?? 0
        setHtml(res.data.html)
      } catch (err) {
        if (!stale) setMessage(err.response?.data?.error ?? 'The page could not be drawn.')
      }
    }, 400)
    return () => {
      stale = true
      clearTimeout(timer)
    }
    // `dirty` is read but not watched: `version` says when to redraw.
  }, [loaded, pageIndex, version])

  // Outlines the selected section and puts its buttons on it.
  const highlight = useCallback(() => {
    const frameDoc = frame.current?.contentDocument
    if (!frameDoc) return
    frameDoc.querySelectorAll('.ed-bar, .ed-add').forEach((el) => el.remove())
    const { docs, pageIndex, selected } = latest.current
    const blocks = docs?.pages.items[pageIndex]?.blocks ?? []
    frameDoc.querySelectorAll('main > div').forEach((el) => {
      const index = Number(el.dataset.block)
      el.toggleAttribute('data-selected', index === selected)
      if (index !== selected || !blocks[index]) return
      const make = (tag, className, text) => Object.assign(frameDoc.createElement(tag), { className, textContent: text })
      const button = (text, action, label, disabled) => {
        const b = make('button', '', text)
        Object.assign(b, { type: 'button', title: label, ariaLabel: label, disabled: Boolean(disabled) })
        b.addEventListener('click', (e) => {
          e.stopPropagation()
          actions.current[action](index)
        })
        return b
      }
      const bar = make('div', 'ed-bar', '')
      bar.append(
        make('span', '', typeName(blocks[index].type)),
        button('↑', 'up', 'Move section up', index === 0),
        button('↓', 'down', 'Move section down', index === blocks.length - 1),
        button('Copy', 'copy', 'Copy section'),
        button(blocks[index].hidden ? 'Show' : 'Hide', 'hide', 'Hide section'),
        button('Delete', 'delete', 'Delete section')
      )
      const add = make('div', 'ed-add', '')
      add.append(button('+ Add section below', 'add', 'Add section below'))
      el.append(bar, add)
    })
  }, [])
  useEffect(highlight, [selected, highlight])

  const prepare = () => {
    const frameDoc = frame.current.contentDocument
    const { docs, pageIndex } = latest.current
    const style = frameDoc.createElement('style')
    style.textContent = EDITOR_CSS
    frameDoc.head.append(style)
    // Links and the form must not leave the editor.
    frameDoc.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) e.preventDefault()
      const element = e.target.closest('main > div')
      if (element) {
        setSelected(Number(element.dataset.block))
        setTab('sections')
        setAdding(false)
      }
    })
    frameDoc.addEventListener('submit', (e) => e.preventDefault())

    const blocks = docs.pages.items[pageIndex].blocks
    const shown = blocks.map((b, i) => (b.hidden ? null : i)).filter((i) => i !== null)
    frameDoc.querySelectorAll('main > div').forEach((element, position) => {
      const index = shown[position]
      element.dataset.block = index
      const at = ['items', pageIndex, 'blocks', index]
      const candidates = strings(blocks[index], at, []).map((c) => ({ ...c, path: ['pages', ...c.path] }))
      for (const key of SOURCES[blocks[index].type] ?? []) {
        strings(docs[key], [key], candidates)
      }
      makeEditable(
        frameDoc,
        element,
        candidates,
        ([key, ...path], value) => change(key, path, value, false),
        () => setVersion((v) => v + 1)
      )
    })
    highlight()
    frame.current.contentWindow.scrollTo({ top: scroll.current, behavior: 'instant' })
    if (reveal.current) frameDoc.querySelector('main > div[data-selected]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    reveal.current = false
  }

  const openPage = (index) => {
    scroll.current = 0
    setSelected(null)
    setAdding(false)
    setPageIndex(index)
    setVersion((v) => v + 1)
  }

  const createPage = (e) => {
    e.preventDefault()
    const title = newName.trim()
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    if (!slug) return setMessage('Give the page a name.')
    if (docs.pages.items.some((p) => p.slug === slug)) return setMessage('A page with that address already exists.')
    const items = [...docs.pages.items, { title, slug, visible: false, blocks: [{ type: 'text', heading: title, body: 'Click here to write.' }] }]
    change('pages', ['items'], items)
    setNewName(null)
    openPage(items.length - 1)
    setTab('sections')
  }

  const movePage = (index, step) => {
    change('pages', ['items'], swapped(docs.pages.items, index, index + step))
    if (pageIndex === index) setPageIndex(index + step)
    else if (pageIndex === index + step) setPageIndex(index)
  }

  const removePage = (index) => {
    if (!window.confirm(`Delete the page "${docs.pages.items[index].title}"? It leaves the live site when you publish.`)) return
    change('pages', ['items'], docs.pages.items.filter((_, i) => i !== index))
    if (index <= pageIndex) openPage(Math.max(0, pageIndex - 1))
  }

  const saveAll = async () => {
    for (const key of dirty) {
      const res = await api.put(`/content/${key}`, { data: docs[key] })
      setDocs((d) => ({ ...d, [key]: res.data.data }))
      setDirty((keys) => keys.filter((k) => k !== key))
      setHasDraft(true)
    }
  }

  const run = async (work, failure) => {
    setBusy(true)
    setMessage('')
    try {
      await work()
    } catch (err) {
      setMessage(err.response?.data?.error ?? failure)
    } finally {
      setBusy(false)
    }
  }

  const save = () =>
    run(async () => {
      await saveAll()
      setMessage('Saved. Visitors see it after you publish.')
    }, 'Saving failed.')

  const publish = () => {
    if (!window.confirm('Put all saved changes on the live site?')) return
    run(async () => {
      await saveAll()
      await api.post('/publish')
      setHasDraft(false)
      setMessage('Published. The live site is up to date.')
    }, 'Publishing failed.')
  }

  const discard = () => {
    if (!window.confirm('Throw away all page changes that are not published yet?')) return
    run(async () => {
      await api.post('/content/pages/discard')
      setDirty((keys) => keys.filter((k) => k !== 'pages'))
      openPage(0)
      await load()
    }, 'Could not discard the changes.')
  }

  const close = () => {
    if (!dirty.length || window.confirm('Leave without saving your changes?')) onClose()
  }

  const status = message || (dirty.length ? 'Unsaved changes' : hasDraft ? 'Saved, not yet published' : 'Everything is live')
  const pageForm = (fields) => <FieldForm fields={fields} value={page} onChange={(next) => change('pages', ['items', pageIndex], next)} />

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-gray-950 text-gray-900 dark:text-white">
      <header className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-black/10 dark:border-white/10">
        <button className={tool} onClick={close}><ArrowLeft size={14} /> Dashboard</button>
        {docs && (
          <label className="flex items-center gap-2 text-xs text-gray-500">
            <span className="hidden sm:inline">Editing</span>
            <select aria-label="Page" className={`${inputClass} !w-auto !py-1.5`} value={pageIndex} onChange={(e) => openPage(Number(e.target.value))}>
              {docs.pages.items.map((p, i) => <option key={i} value={i}>{p.title}{p.visible === false ? ' (not published)' : ''}</option>)}
            </select>
          </label>
        )}
        <div className="flex gap-1">
          {[[false, Monitor, 'Desktop'], [true, Smartphone, 'Phone']].map(([value, Icon, label]) => (
            <button key={label} aria-pressed={mobile === value} className={`${tool} ${mobile === value ? '!bg-purple-500 text-white' : ''}`} onClick={() => setMobile(value)}>
              <Icon size={14} /> <span className="hidden lg:inline">{label}</span>
            </button>
          ))}
        </div>
        <span role="status" className="flex-1 min-w-32 text-right text-xs text-gray-500">{status}</span>
        <button className={tool} disabled={busy || !dirty.length} onClick={save}>Save draft</button>
        <button className={primary} disabled={busy || (!dirty.length && !hasDraft)} onClick={publish}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Rocket size={14} />} Publish
        </button>
      </header>

      <div className="flex-1 flex flex-col-reverse md:flex-row min-h-0">
        <aside className="md:w-96 h-2/5 md:h-auto flex flex-col border-t md:border-t-0 md:border-r border-black/10 dark:border-white/10">
          <div role="tablist" className="flex gap-1 p-2 border-b border-black/10 dark:border-white/10">
            {[['sections', 'Sections'], ['settings', 'Page settings'], ['pages', 'All pages']].map(([key, label]) => (
              <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`flex-1 py-2 rounded-lg text-sm ${tab === key ? 'bg-purple-500 text-white' : 'hover:bg-black/5 dark:hover:bg-white/10'}`}>
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {page && tab === 'sections' && adding && (
              <>
                <button className={tool} onClick={() => setAdding(false)}><ArrowLeft size={14} /> Back</button>
                <p className="text-sm font-medium">Choose a section to add {block ? `below "${typeName(block.type)}"` : 'at the end'}</p>
                <div className="space-y-2">
                  {BLOCK_TYPES.map(([type, name]) => {
                    const [Icon, hint] = TYPE_INFO[type] ?? [FileText, '']
                    return (
                      <button key={type} onClick={() => addBlock(type)} className={`${card} w-full flex items-center gap-3 p-3 text-left hover:border-purple-500 hover:bg-purple-500/10`}>
                        <Icon size={18} className="shrink-0 text-purple-500" />
                        <span><span className="block text-sm font-medium">{name}</span><span className="block text-xs text-gray-500">{hint}</span></span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {page && tab === 'sections' && !adding && !block && (
              <>
                <p className="text-sm rounded-xl p-3 bg-purple-500/10">Click any text on the page and type to change it. Click a section to move, copy or edit it.</p>
                <ol className="space-y-2">
                  {page.blocks.map((b, i) => (
                    <li key={i} className={`${card} flex items-center gap-1 p-1 ${b.hidden ? 'opacity-50' : ''}`}>
                      <button onClick={() => pick(i)} className="flex-1 min-w-0 text-left px-2 py-1.5 text-sm truncate">
                        {typeName(b.type)}{b.hidden ? ' (hidden)' : ''}
                        {b.heading && <span className="block text-xs text-gray-500 truncate">{b.heading}</span>}
                      </button>
                      <button className={tool} disabled={i === 0} onClick={() => moveBlock(i, -1)} aria-label={`Move ${typeName(b.type)} up`}><ArrowUp size={14} /></button>
                      <button className={tool} disabled={i === page.blocks.length - 1} onClick={() => moveBlock(i, 1)} aria-label={`Move ${typeName(b.type)} down`}><ArrowDown size={14} /></button>
                    </li>
                  ))}
                </ol>
                <button className={`${primary} w-full justify-center`} onClick={() => setAdding(true)}><Plus size={14} /> Add section</button>
              </>
            )}

            {page && tab === 'sections' && !adding && block && (
              <>
                <button className={tool} onClick={() => pick(null)}><ArrowLeft size={14} /> All sections</button>
                <p className="font-medium">{typeName(block.type)}</p>
                <div className="flex flex-wrap gap-2">
                  <button className={tool} disabled={selected === 0} onClick={() => moveBlock(selected, -1)}><ArrowUp size={14} /> Up</button>
                  <button className={tool} disabled={selected === page.blocks.length - 1} onClick={() => moveBlock(selected, 1)}><ArrowDown size={14} /> Down</button>
                  <button className={tool} onClick={() => copyBlock(selected)}><Copy size={14} /> Copy</button>
                  <button className={tool} onClick={() => toggleBlock(selected)}>{block.hidden ? <Eye size={14} /> : <EyeOff size={14} />} {block.hidden ? 'Show' : 'Hide'}</button>
                  <button className={`${tool} text-red-500`} onClick={() => removeBlock(selected)}><Trash2 size={14} /> Delete</button>
                </div>
                <FieldForm fields={BLOCK_FIELDS.filter((f) => f.key !== 'hidden' && f.key !== 'type')} value={block} onChange={(next) => change('pages', ['items', pageIndex, 'blocks', selected], next)} />
                {(SOURCES[block.type] ?? []).map((key) => (
                  <details key={key} className={`${card} p-3`}>
                    <summary className="cursor-pointer text-sm font-medium">Edit {DOCS[key].title.toLowerCase()} details</summary>
                    <p className="text-xs text-gray-500 pt-1">Shared: changes show on every page that uses them.</p>
                    <div className="pt-3">
                      <FieldForm fields={DOCS[key].fields} value={docs[key]} onChange={(next) => change(key, [], next)} />
                    </div>
                  </details>
                ))}
                <button className={`${primary} w-full justify-center`} onClick={() => setAdding(true)}><Plus size={14} /> Add section below</button>
              </>
            )}

            {page && tab === 'settings' && (
              <>
                <p className="font-medium">{page.title}</p>
                <p className="text-xs text-gray-500 break-all">Address: /{page.slug ? `${page.slug}/` : ''}</p>
                {pageForm(PAGE_FIELDS.filter((f) => BASIC_KEYS.includes(f.key)))}
                <details className={`${card} p-3`}>
                  <summary className="cursor-pointer text-sm font-medium">Search engines and social sharing</summary>
                  <div className="pt-3">{pageForm(PAGE_FIELDS.filter((f) => !BASIC_KEYS.includes(f.key)))}</div>
                </details>
              </>
            )}

            {docs && tab === 'pages' && (
              <>
                <p className="text-xs text-gray-500">This is the order of your menu. Click a page to edit it.</p>
                <ol className="space-y-2">
                  {docs.pages.items.map((p, i) => (
                    <li key={i} className={`${card} flex items-center gap-1 p-1 ${i === pageIndex ? '!border-purple-500 bg-purple-500/10' : ''}`}>
                      <button onClick={() => { openPage(i); setTab('sections') }} className="flex-1 min-w-0 text-left px-2 py-1.5 text-sm truncate">
                        {p.title}
                        <span className="block text-xs text-gray-500 truncate">
                          /{p.slug ? `${p.slug}/` : ''}{p.visible === false ? ' · not published' : p.unlisted ? ' · no links' : p.inFooter ? ' · footer' : ''}
                        </span>
                      </button>
                      <button className={tool} disabled={i === 0} onClick={() => movePage(i, -1)} aria-label={`Move page ${p.title} up`}><ArrowUp size={14} /></button>
                      <button className={tool} disabled={i === docs.pages.items.length - 1} onClick={() => movePage(i, 1)} aria-label={`Move page ${p.title} down`}><ArrowDown size={14} /></button>
                      <button className={`${tool} text-red-500`} disabled={!p.slug} onClick={() => removePage(i)} aria-label={`Delete page ${p.title}`}><Trash2 size={14} /></button>
                    </li>
                  ))}
                </ol>
                {newName === null ? (
                  <button className={`${primary} w-full justify-center`} onClick={() => setNewName('')}><Plus size={14} /> New page</button>
                ) : (
                  <form onSubmit={createPage} className={`${card} p-3 space-y-2`}>
                    <input autoFocus aria-label="New page name" placeholder="Page name, e.g. Services" className={inputClass} value={newName} onChange={(e) => setNewName(e.target.value)} />
                    <div className="flex gap-2 justify-end">
                      <button type="button" className={tool} onClick={() => setNewName(null)}>Cancel</button>
                      <button type="submit" className={primary}>Create page</button>
                    </div>
                  </form>
                )}
                {(hasDraft || dirty.includes('pages')) && (
                  <button className="text-xs text-red-500 underline" disabled={busy} onClick={discard}>Discard unpublished page changes</button>
                )}
              </>
            )}
          </div>
        </aside>

        <div className="flex-1 min-h-0 flex justify-center bg-gray-500/10">
          {html ? (
            <iframe ref={frame} title="Page editor" sandbox="allow-same-origin" srcDoc={html} onLoad={prepare} className={`h-full bg-white ${mobile ? 'w-[390px]' : 'w-full'}`} />
          ) : (
            <Loader2 className="animate-spin text-purple-400 m-auto" />
          )}
        </div>
      </div>
    </div>
  )
}
