import { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';

const SiteContentContext = createContext();

// When the CMS opens this site with ?preview=1, show unpublished drafts
// instead of the live content. The preview endpoint is auth-protected —
// the CMS's login cookie is shared across the domain/subdomain pair via a
// COOKIE_DOMAIN set on the server, so `withCredentials` here picks it up.
const isPreview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === '1';

export const SiteContentProvider = ({ children }) => {
  const [siteSettings, setSiteSettings] = useState(null);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    axios
      .get(isPreview ? '/api/cms/preview/sections' : '/api/sections', { withCredentials: isPreview })
      .then((res) => {
        if (cancelled) return;
        setSiteSettings(res.data.siteSettings);
        setSections(res.data.sections || []);
      })
      .catch((err) => {
        console.error('Failed to load site content:', err);
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SiteContentContext.Provider value={{ siteSettings, sections, loading, error, isPreview }}>
      {children}
    </SiteContentContext.Provider>
  );
};

export const useSiteContent = () => useContext(SiteContentContext);
