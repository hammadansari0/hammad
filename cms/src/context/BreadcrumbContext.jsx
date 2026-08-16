import { createContext, useContext, useState } from 'react'

const BreadcrumbContext = createContext(null)

export function BreadcrumbProvider({ children }) {
  const [crumbs, setCrumbs] = useState([])
  return <BreadcrumbContext.Provider value={{ crumbs, setCrumbs }}>{children}</BreadcrumbContext.Provider>
}

export function useBreadcrumbs() {
  return useContext(BreadcrumbContext)
}
