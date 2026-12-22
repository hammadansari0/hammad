import { useEffect } from 'react'
import { useBreadcrumbs } from '../context/BreadcrumbContext'
import DocEditor from './DocEditor'

export default function PagesPanel() {
  const { setCrumbs } = useBreadcrumbs()
  useEffect(() => {
    setCrumbs([{ label: 'Pages' }])
  }, [setCrumbs])
  return <DocEditor docKey="pages" />
}
