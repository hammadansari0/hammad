import { Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react'

export default function RepeatableList({ items, onChange, renderItem, newItem, addLabel = 'Add item' }) {
  const list = items || []

  const update = (idx, next) => {
    const copy = [...list]
    copy[idx] = next
    onChange(copy)
  }
  const remove = (idx) => onChange(list.filter((_, i) => i !== idx))
  const move = (idx, dir) => {
    const target = idx + dir
    if (target < 0 || target >= list.length) return
    const copy = [...list]
    ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
    onChange(copy)
  }
  const add = () => onChange([...list, typeof newItem === 'function' ? newItem() : newItem])

  return (
    <div className="space-y-3">
      {list.map((item, idx) => (
        <div
          key={idx}
          className="flex items-start gap-2 rounded-2xl bg-gray-50 dark:bg-white/5 border border-black/10 dark:border-white/10 p-3"
        >
          <div className="flex-1 min-w-0">{renderItem(item, (next) => update(idx, next), idx)}</div>
          <div className="flex flex-col gap-1 shrink-0">
            <button
              type="button"
              onClick={() => move(idx, -1)}
              disabled={idx === 0}
              className="p-1.5 rounded-lg bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Move up"
            >
              <ChevronUp size={14} />
            </button>
            <button
              type="button"
              onClick={() => move(idx, 1)}
              disabled={idx === list.length - 1}
              className="p-1.5 rounded-lg bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Move down"
            >
              <ChevronDown size={14} />
            </button>
            <button
              type="button"
              onClick={() => remove(idx)}
              className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 dark:text-red-400"
              title="Remove"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="flex items-center gap-2 text-sm px-4 py-2 rounded-full bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 border border-black/10 dark:border-white/10 transition-colors"
      >
        <Plus size={14} />
        {addLabel}
      </button>
    </div>
  )
}
