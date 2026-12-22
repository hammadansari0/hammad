import { useEffect } from 'react'
import { useBreadcrumbs } from '../context/BreadcrumbContext'
import { useSessionState } from '../utils/usePersistentState'
import DocEditor from './DocEditor'
import { DOCS } from '../content/fields'

const KEYS = Object.keys(DOCS).filter((k) => !['pages', 'seo'].includes(k))

export default function ContentPanel() {
  const [active, setActive] = useSessionState('cms:content:doc', 'profile')
  const { setCrumbs } = useBreadcrumbs()

  useEffect(() => {
    setCrumbs([{ label: 'Content' }, { label: DOCS[active].title }])
  }, [active, setCrumbs])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {KEYS.map((key) => (
          <button
            key={key}
            onClick={() => setActive(key)}
            className={`px-4 py-1.5 rounded-full text-sm ${key === active ? 'bg-purple-500 text-white' : 'bg-black/5 dark:bg-white/5'}`}
          >
            {DOCS[key].title}
          </button>
        ))}
      </div>
      <DocEditor key={active} docKey={active} />
    </div>
  )
}
