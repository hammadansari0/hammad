// A content list as cards; clicking one opens just that item.
import { ArrowDown, ArrowLeft, ArrowUp, ChevronRight, Plus, Trash2 } from 'lucide-react'
import FieldForm from './FieldForm'
import ShareLinkedIn from './ShareLinkedIn'
import { SEO_FIELDS } from '../content/fields'

const dates = (i) => (i.start ? `${i.start} – ${i.current ? 'now' : i.end || ''}` : i.duration)
const join = (...parts) => parts.filter(Boolean).join(' · ')

// What each kind of card shows.
const CARDS = {
  blog: { name: 'post', title: (i) => i.title, sub: (i) => join(i.date, (i.tags ?? []).join(', ')), text: (i) => i.summary, badge: (i) => i.hidden && 'Hidden', fresh: () => ({ date: new Date().toISOString().slice(0, 10) }) },
  projects: { name: 'project', title: (i) => i.name, sub: (i) => (i.tech ?? []).join(', '), text: (i) => i.summary || i.description, badge: (i) => i.featured && 'Featured' },
  experience: { name: 'role', title: (i) => i.role, sub: (i) => join(i.company, dates(i)), text: (i) => (i.bullets ?? []).join(' ') },
  education: { name: 'entry', title: (i) => i.degree, sub: (i) => join(i.institution, dates(i)), text: (i) => join(i.grade, i.details) },
  certifications: { name: 'certification', title: (i) => i.name, sub: (i) => join(i.issuer, i.date), text: (i) => i.url },
  skills: { name: 'group', title: (i) => i.label, sub: (i) => `${(i.skills ?? []).length} skills`, text: (i) => (i.skills ?? []).join(', ') },
}

const tool = 'flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 disabled:opacity-30'
const SEO_KEYS = SEO_FIELDS.map((f) => f.key)

export default function CardList({ docKey, field, items = [], onChange, open, onOpen, unpublished }) {
  const card = CARDS[docKey]
  const item = items[open]
  const title = (i) => card.title(i) || `Untitled ${card.name}`
  const move = (index, step) => {
    const copy = [...items]
    ;[copy[index], copy[index + step]] = [copy[index + step], copy[index]]
    onChange(copy)
    if (open === index) onOpen(index + step)
  }
  const remove = (index) => {
    if (!window.confirm(`Delete "${title(items[index])}"?`)) return
    onChange(items.filter((_, i) => i !== index))
    onOpen(null)
  }
  const add = () => {
    onChange([...items, { ...structuredClone(field.newItem), ...card.fresh?.() }])
    onOpen(items.length)
  }

  if (item) {
    const main = field.fields.filter((f) => !SEO_KEYS.includes(f.key))
    const seo = field.fields.filter((f) => SEO_KEYS.includes(f.key))
    const update = (next) => onChange(items.map((old, i) => (i === open ? next : old)))
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={tool} onClick={() => onOpen(null)}><ArrowLeft size={14} /> All {card.name === 'entry' ? 'entries' : `${card.name}s`}</button>
          <span className="flex-1" />
          {docKey === 'blog' && <ShareLinkedIn post={item} unpublished={unpublished} />}
          <button type="button" className={`${tool} text-red-500`} onClick={() => remove(open)}><Trash2 size={14} /> Delete</button>
        </div>
        <h2 className="text-xl font-semibold break-words">{title(item)}</h2>
        <FieldForm fields={main} value={item} onChange={update} />
        {seo.length > 0 && (
          <details className="rounded-xl border border-black/10 dark:border-white/10 p-3">
            <summary className="cursor-pointer text-sm font-medium">Search engines and social sharing (optional)</summary>
            <div className="pt-3"><FieldForm fields={seo} value={item} onChange={update} /></div>
          </details>
        )}
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((entry, i) => (
        <article key={i} className="group flex flex-col rounded-2xl border border-black/10 dark:border-white/10 bg-gray-50 dark:bg-white/5 overflow-hidden hover:border-purple-500 hover:shadow-lg hover:shadow-purple-500/10 transition">
          <button type="button" onClick={() => onOpen(i)} className="flex-1 flex flex-col text-left">
            {entry.image && <img src={entry.image} alt="" className="w-full h-32 object-cover" />}
            <span className="flex flex-col gap-1.5 p-4">
              <span className="flex items-start gap-2">
                <span className="flex-1 font-semibold break-words">{title(entry)}</span>
                <ChevronRight size={16} className="shrink-0 mt-1 text-gray-400 group-hover:text-purple-500" />
              </span>
              {card.badge?.(entry) && <span className="self-start px-2 py-0.5 rounded-full text-xs bg-purple-500/15 text-purple-600 dark:text-purple-300">{card.badge(entry)}</span>}
              <span className="text-xs text-gray-500">{card.sub(entry)}</span>
              <span className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">{card.text(entry)}</span>
            </span>
          </button>
          <div className="flex items-center gap-2 px-4 pb-3">
            <button type="button" className={tool} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${title(entry)} earlier`}><ArrowUp size={14} /></button>
            <button type="button" className={tool} disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${title(entry)} later`}><ArrowDown size={14} /></button>
            <span className="flex-1" />
            {docKey === 'blog' && <ShareLinkedIn post={entry} unpublished={unpublished} />}
          </div>
        </article>
      ))}
      <button type="button" onClick={add} className="min-h-40 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-black/15 dark:border-white/15 text-sm text-gray-500 hover:border-purple-500 hover:text-purple-500">
        <Plus size={22} /> {field.addLabel}
      </button>
    </div>
  )
}
