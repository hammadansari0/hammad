import { useEffect, useState } from 'react'
import { MousePointerClick } from 'lucide-react'
import VisualEditor from './VisualEditor'
import { useBreadcrumbs } from '../context/BreadcrumbContext'
import DocEditor from './DocEditor'

export default function PagesPanel() {
  const { setCrumbs } = useBreadcrumbs()
  const [visual, setVisual] = useState(false)
  useEffect(() => {
    setCrumbs([{ label: 'Pages' }])
  }, [setCrumbs])
  // The form is unmounted meanwhile, so it reloads whatever the editor saved.
  if (visual) return <VisualEditor onClose={() => setVisual(false)} />
  return (
    <div className="space-y-4">
      <button onClick={() => setVisual(true)} className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white text-sm font-medium">
        <MousePointerClick size={16} /> Open visual editor
      </button>
      <DocEditor docKey="pages" />
    </div>
  )
}
