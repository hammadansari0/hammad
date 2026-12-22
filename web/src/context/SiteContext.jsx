import { createContext, useContext } from 'react';

const SiteContext = createContext(null);

// `data` is one page's worth of published content, produced by ssr.jsx.
// `href` prefixes internal links, so the CMS preview can stay inside itself.
export function SiteProvider({ data, children }) {
  const href = (path) => (path.startsWith('/') ? `${data.base ?? ''}${path}` : path);
  return <SiteContext.Provider value={{ ...data, href }}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
