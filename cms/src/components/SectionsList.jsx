import { useEffect, useState } from 'react'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, rectSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { Loader2, Plus } from 'lucide-react'
import api from '../api/client'
import { useBreadcrumbs } from '../context/BreadcrumbContext'
import { useSessionState } from '../utils/usePersistentState'
import SectionCard from './SectionCard'
import SectionDetail from './SectionDetail'
import AddSectionModal from './AddSectionModal'

export default function SectionsList() {
  const [sections, setSections] = useState(null)
  const [error, setError] = useState('')
  const [reorderError, setReorderError] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedId, setSelectedId] = useSessionState('cms:sections:selectedId', null)
  const { setCrumbs } = useBreadcrumbs()

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const load = async () => {
    try {
      const res = await api.get('/sections')
      setSections(res.data.sort((a, b) => a.sortOrder - b.sortOrder))
    } catch {
      setError('Failed to load sections.')
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleUpdated = (updated) => {
    setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
  }

  const handleDeleted = (id) => {
    setSections((prev) => prev.filter((s) => s.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  const handleDragEnd = async (event) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = sections.findIndex((s) => s.id === active.id)
    const newIndex = sections.findIndex((s) => s.id === over.id)
    const reordered = arrayMove(sections, oldIndex, newIndex)
    const previous = sections
    setSections(reordered)
    setReorderError('')

    try {
      await api.patch('/sections/reorder', { order: reordered.map((s) => s.id) })
    } catch {
      setSections(previous)
      setReorderError('Reordering failed — reverted.')
    }
  }

  const selected = sections?.find((s) => s.id === selectedId)

  useEffect(() => {
    if (sections && selectedId && !selected) setSelectedId(null)
  }, [sections, selectedId, selected])

  useEffect(() => {
    if (selected) {
      setCrumbs([{ label: 'Sections', onClick: () => setSelectedId(null) }, { label: selected.title }])
    } else {
      setCrumbs([{ label: 'Sections' }])
    }
  }, [selectedId, selected?.title])

  if (error) return <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>
  if (!sections) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 size={24} className="animate-spin text-purple-400" />
      </div>
    )
  }

  if (selected) {
    return <SectionDetail section={selected} onUpdated={handleUpdated} />
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 text-sm px-4 py-2 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white font-medium"
        >
          <Plus size={14} />
          Add section
        </button>
      </div>

      {reorderError && <p className="text-sm text-red-500 dark:text-red-400">{reorderError}</p>}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={sections.map((s) => s.id)} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {sections.map((section) => (
              <SectionCard
                key={section.id}
                section={section}
                onOpen={(s) => setSelectedId(s.id)}
                onUpdated={handleUpdated}
                onDeleted={handleDeleted}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {showAddModal && (
        <AddSectionModal
          onClose={() => setShowAddModal(false)}
          onCreated={(created) => {
            setSections((prev) => [...prev, created])
            setShowAddModal(false)
          }}
        />
      )}
    </div>
  )
}
