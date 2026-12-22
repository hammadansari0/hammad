// Edit a page on the page itself. The server renders the unsaved content with
// the real site templates; this component makes that copy clickable.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Loader2, Monitor, Plus, Smartphone, Trash2, X } from 'lucide-react'
import api from '../api/client'
import FieldForm from './FieldForm'
import { BLOCK_FIELDS, DOCS } from '../content/fields'
import { inputClass } from './editors/formStyles'

// Shared content each block shows, editable from that block as well.
const SOURCES = {
  hero: ['profile'],
  about: ['profile', 'skills'],
  experience: ['experience'],
  education: ['education'],
  certifications: ['certifications'],
  projects: ['projects'],
}
const BLOCK_TYPES = BLOCK_FIELDS[0].options
const typeName = (type) => BLOCK_TYPES.find(([v]) => v === type)?.[1] ?? type
// Values that are settings rather than words on the page.
const NOT_TEXT = ['type', 'id', 'slug', 'platform', 'ctaHref']

const EDITOR_CSS = `
  [style*="opacity:0"] { opacity: 1 !important; transform: none !important; }
  main > div { position: relative; cursor: pointer; outline: 2px dashed transparent; outline-offset: -2px; min-height: 3rem; }
  main > div:hover { outline-color: rgba(168, 85, 247, .6); }
  main > div[data-selected] { outline: 2px solid #a855f7; }
  .fixed.bottom-0.inset-x-0 { display: none; }
  [contenteditable] { cursor: text; white-space: pre-wrap; }
  [contenteditable]:hover, [contenteditable]:focus { outline: 1px solid #ec4899; outline-offset: 2px; }
`

const setIn = (target, [key, ...rest], value) => {
  const copy = Array.isArray(target) ? [...target] : { ...target }
  copy[key] = rest.length ? setIn(copy[key], rest, value) : value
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

// Turns the text on a block into type-over fields by matching it to the content.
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

export default function VisualEditor({ onClose }) {
  const [docs, setDocs] = useState(null)
  const [dirty, setDirty] = useState([])
  const [pageIndex, setPageIndex] = useState(0)
  const [selected, setSelected] = useState(null)
  const [version, setVersion] = useState(0) // bumps when the canvas must be redrawn
  const [html, setHtml] = useState('')
  const [mobile, setMobile] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const frame = useRef(null)
  const scroll = useRef(0)
  const latest = useRef()
  latest.current = { docs, pageIndex, selected }

  useEffect(() => {
    api
      .get('/content')
      .then((res) => setDocs(Object.fromEntries(Object.entries(res.data).map(([key, doc]) => [key, doc.data]))))
      .catch(() => setMessage('Failed to load content.'))
  }, [])

  useEffect(() => {
    if (!dirty.length) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const page = docs?.pages.items[pageIndex]
  const block = page?.blocks[selected]

  const change = useCallback((key, path, value, redraw = true) => {
    setDocs((d) => ({ ...d, [key]: setIn(d[key], path, value) }))
    setDirty((keys) => (keys.includes(key) ? keys : [...keys, key]))
    if (redraw) setVersion((v) => v + 1)
  }, [])

  const setBlocks = (blocks, select) => {
    change('pages', ['items', pageIndex, 'blocks'], blocks)
    setSelected(select)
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
        setMessage('')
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

  const highlight = useCallback(() => {
    frame.current?.contentDocument?.querySelectorAll('main > div').forEach((el) => {
      el.toggleAttribute('data-selected', Number(el.dataset.block) === latest.current.selected)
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
      if (element) setSelected(Number(element.dataset.block))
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
  }

  const openPage = (index) => {
    scroll.current = 0
    setSelected(null)
    setPageIndex(index)
  }

  const addPage = () => {
    const title = window.prompt('Name of the new page')?.trim()
    if (!title) return
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    if (docs.pages.items.some((p) => p.slug === slug) || !slug) return setMessage('A page with that address already exists.')
    const items = [...docs.pages.items, { title, slug, visible: false, blocks: [{ type: 'text', heading: title, body: 'Click here to write.' }] }]
    change('pages', ['items'], items)
    openPage(items.length - 1)
  }

  const addBlock = (type) => {
    const at = selected === null ? page.blocks.length : selected + 1
    const fresh = { type, heading: type === 'hero' ? '' : typeName(type), body: type === 'text' ? 'Click here to write.' : '', items: [] }
    setBlocks([...page.blocks.slice(0, at), fresh, ...page.blocks.slice(at)], at)
  }

  const move = (step) => {
    const blocks = [...page.blocks]
    const to = selected + step
    ;[blocks[selected], blocks[to]] = [blocks[to], blocks[selected]]
    setBlocks(blocks, to)
  }

  const save = async () => {
    setBusy(true)
    setMessage('')
    try {
      for (const key of dirty) {
        const res = await api.put(`/content/${key}`, { data: docs[key] })
        setDocs((d) => ({ ...d, [key]: res.data.data }))
        setDirty((keys) => keys.filter((k) => k !== key))
      }
      setMessage('Saved as draft. Press Publish site to put it live.')
    } catch (err) {
      setMessage(err.response?.data?.error ?? 'Saving failed.')
    } finally {
      setBusy(false)
    }
  }

  const close = () => {
    if (!dirty.length || window.confirm('Leave without saving your changes?')) onClose()
  }

  const tool = 'p-2 rounded-lg bg-black/5 dark:bg-white/10 disabled:opacity-30'

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-gray-950 text-gray-900 dark:text-white">
      <header className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-black/10 dark:border-white/10">
        <button className={tool} onClick={close} aria-label="Close editor"><X size={16} /></button>
        {docs && (
          <>
            <select aria-label="Page" className={`${inputClass} !w-auto`} value={pageIndex} onChange={(e) => openPage(Number(e.target.value))}>
              {docs.pages.items.map((p, i) => <option key={i} value={i}>{p.title}{p.visible === false ? ' (not published)' : ''}</option>)}
            </select>
            <button className="flex items-center gap-1 px-3 py-2 rounded-full text-sm bg-black/5 dark:bg-white/10" onClick={addPage}><Plus size={14} /> New page</button>
          </>
        )}
        <button className={tool} onClick={() => setMobile(!mobile)} aria-label={mobile ? 'Desktop view' : 'Phone view'}>
          {mobile ? <Monitor size={16} /> : <Smartphone size={16} />}
        </button>
        <span role="status" className="flex-1 text-xs text-gray-500">{message || (dirty.length ? 'Unsaved changes' : 'Click any text to type over it, or a block to change it.')}</span>
        <button disabled={busy || !dirty.length} onClick={save} className="flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white text-sm font-medium disabled:opacity-50">
          {busy && <Loader2 size={14} className="animate-spin" />} Save draft
        </button>
      </header>

      <div className="flex-1 flex flex-col-reverse md:flex-row min-h-0">
        <aside className="md:w-96 h-2/5 md:h-auto overflow-y-auto border-t md:border-t-0 md:border-r border-black/10 dark:border-white/10 p-4 space-y-4">
          {page && (
            <>
              <label className="block text-xs text-gray-500">
                Add a block {block ? 'below the selected one' : 'at the end'}
                <select aria-label="Add a block" className={inputClass} value="" onChange={(e) => e.target.value && addBlock(e.target.value)}>
                  <option value="">Choose…</option>
                  {BLOCK_TYPES.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                </select>
              </label>

              <ol className="space-y-1">
                <li>
                  <button onClick={() => setSelected(null)} className={`w-full text-left px-3 py-1.5 rounded-lg text-sm ${block ? 'bg-black/5 dark:bg-white/5' : 'bg-purple-500/20 text-purple-500'}`}>
                    Page settings (address, menu, publishing, SEO)
                  </button>
                </li>
                {page.blocks.map((b, i) => (
                  <li key={i}>
                    <button onClick={() => setSelected(i)} className={`w-full text-left px-3 py-1.5 rounded-lg text-sm truncate ${i === selected ? 'bg-purple-500/20 text-purple-500' : 'bg-black/5 dark:bg-white/5'} ${b.hidden ? 'opacity-50' : ''}`}>
                      {typeName(b.type)}{b.heading ? ` · ${b.heading}` : ''}
                    </button>
                  </li>
                ))}
              </ol>

              {block ? (
                <div className="space-y-3 border-t border-black/10 dark:border-white/10 pt-3">
                  <div className="flex gap-2">
                    <button className={tool} disabled={selected === 0} onClick={() => move(-1)} aria-label="Move block up"><ArrowUp size={14} /></button>
                    <button className={tool} disabled={selected === page.blocks.length - 1} onClick={() => move(1)} aria-label="Move block down"><ArrowDown size={14} /></button>
                    <button className={tool} onClick={() => setBlocks([...page.blocks.slice(0, selected + 1), structuredClone(block), ...page.blocks.slice(selected + 1)], selected + 1)} aria-label="Duplicate block"><Copy size={14} /></button>
                    <button className={tool} onClick={() => change('pages', ['items', pageIndex, 'blocks', selected, 'hidden'], !block.hidden)} aria-label={block.hidden ? 'Show block' : 'Hide block'}>{block.hidden ? <Eye size={14} /> : <EyeOff size={14} />}</button>
                    <button className={tool} onClick={() => window.confirm('Delete this block?') && setBlocks(page.blocks.filter((_, i) => i !== selected), null)} aria-label="Delete block"><Trash2 size={14} /></button>
                  </div>
                  <FieldForm fields={BLOCK_FIELDS.filter((f) => f.key !== 'hidden')} value={block} onChange={(next) => change('pages', ['items', pageIndex, 'blocks', selected], next)} />
                  {(SOURCES[block.type] ?? []).map((key) => (
                    <details key={key} className="rounded-xl border border-black/10 dark:border-white/10 p-3">
                      <summary className="cursor-pointer text-sm font-medium">{DOCS[key].title} (shared by every page that shows it)</summary>
                      <div className="pt-3">
                        <FieldForm
                          fields={DOCS[key].fields}
                          value={docs[key]}
                          onChange={(next) => {
                            setDocs((d) => ({ ...d, [key]: next }))
                            setDirty((keys) => (keys.includes(key) ? keys : [...keys, key]))
                            setVersion((v) => v + 1)
                          }}
                        />
                      </div>
                    </details>
                  ))}
                </div>
              ) : (
                <div className="border-t border-black/10 dark:border-white/10 pt-3">
                  <p className="text-sm font-medium mb-2">Page settings</p>
                  <FieldForm fields={DOCS.pages.fields[0].fields.filter((f) => f.type !== 'list')} value={page} onChange={(next) => change('pages', ['items', pageIndex], next)} />
                </div>
              )}
            </>
          )}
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
