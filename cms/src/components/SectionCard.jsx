import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Eye, EyeOff, Trash2, Lock, ChevronRight } from 'lucide-react'
import api from '../api/client'

export default function SectionCard({ section, onOpen, onUpdated, onDeleted }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const toggleVisibility = async (e) => {
    e.stopPropagation()
    try {
      const res = await api.patch(`/sections/${section.id}/visibility`, { isVisible: !section.isVisible })
      onUpdated(res.data)
    } catch {
      // non-fatal, card just won't reflect the change
    }
  }

  const handleDelete = async (e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete "${section.title}"? This cannot be undone.`)) return
    try {
      await api.delete(`/sections/${section.id}`)
      onDeleted(section.id)
    } catch {
      // non-fatal
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onOpen(section)}
      className="cursor-pointer rounded-2xl bg-gray-50 dark:bg-white/5 border border-black/10 dark:border-white/10 hover:border-purple-500/40 transition-colors p-4 flex items-center gap-3"
    >
      <button
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        className="cursor-grab active:cursor-grabbing text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 touch-none shrink-0"
        title="Drag to reorder"
      >
        <GripVertical size={18} />
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium truncate">{section.title}</span>
          <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-gray-500 dark:text-gray-400">
            {section.type}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          {!section.isVisible && (
            <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-600 dark:text-yellow-400">
              Hidden
            </span>
          )}
          {section.hasDraft && (
            <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-300">
              Unpublished draft
            </span>
          )}
        </div>
      </div>

      <button
        onClick={toggleVisibility}
        className="p-2 rounded-lg bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 shrink-0"
        title={section.isVisible ? 'Hide section' : 'Show section'}
      >
        {section.isVisible ? <Eye size={16} /> : <EyeOff size={16} className="text-yellow-500 dark:text-yellow-400" />}
      </button>

      {section.isRemovable ? (
        <button
          onClick={handleDelete}
          className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 dark:text-red-400 shrink-0"
          title="Delete section"
        >
          <Trash2 size={16} />
        </button>
      ) : (
        <span className="p-2 rounded-lg text-gray-400 dark:text-gray-600 shrink-0" title="Original sections can't be deleted">
          <Lock size={16} />
        </span>
      )}

      <ChevronRight size={16} className="text-gray-400 shrink-0" />
    </div>
  )
}
