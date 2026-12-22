// When a published page or project changes address, keep the old one working.
const addresses = (content) =>
  new Map([
    ...(content.pages?.items ?? []).map((p) => [`page:${p.id}`, p.slug ? `/${p.slug}/` : '/']),
    ...(content.projects?.items ?? []).map((p) => [`project:${p.id}`, `/projects/${p.slug}/`]),
  ]);

// Returns the redirect list with one entry added per moved address.
export function redirectsAfterMove(published, next) {
  const before = addresses(published);
  let redirects = next.seo?.redirects ?? [];
  for (const [id, to] of addresses(next)) {
    const from = before.get(id);
    if (!from || from === to || from === '/') continue;
    redirects = redirects
      .filter((r) => r.from !== from && r.from !== to)
      // Older redirects to the old address jump straight to the new one.
      .map((r) => (r.to === from ? { ...r, to } : r));
    redirects.push({ from, to });
  }
  return redirects;
}
