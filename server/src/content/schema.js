// The shape of every content document. normalize() keeps only these fields
// with these types, so nothing unexpected reaches the database or the site.

const str = 'string';
const bool = 'boolean';
const list = (of) => ({ list: of });

// Search and sharing settings, the same for pages and projects. Empty fields
// fall back to sensible values when the site is rendered.
const SEO_FIELDS = {
  seoTitle: str, metaDescription: str, shareTitle: str, shareDescription: str, shareImage: str,
  canonical: str, noindex: bool, hideFromSitemap: bool,
};

export const SCHEMAS = {
  profile: {
    name: str, greeting: str, headline: str, tagline: str, summary: str, email: str,
    phone: str, location: str, photo: str, heroImage: str,
    links: list({ platform: str, url: str }),
  },
  experience: {
    items: list({ company: str, role: str, location: str, start: str, end: str, current: bool, duration: str, bullets: list(str) }),
  },
  education: {
    items: list({ institution: str, degree: str, start: str, end: str, duration: str, grade: str, details: str }),
  },
  projects: {
    items: list({ ...SEO_FIELDS, id: str, slug: str, name: str, summary: str, description: str, tech: list(str), image: str, liveUrl: str, githubUrl: str, featured: bool }),
  },
  blog: {
    items: list({ ...SEO_FIELDS, id: str, slug: str, title: str, date: str, summary: str, body: str, image: str, tags: list(str), hidden: bool }),
  },
  skills: { groups: list({ label: str, skills: list(str) }) },
  certifications: { items: list({ name: str, issuer: str, date: str, url: str }) },
  pages: {
    items: list({
      ...SEO_FIELDS, id: str, title: str, slug: str, visible: bool, inFooter: bool, unlisted: bool,
      blocks: list({ type: str, hidden: bool, heading: str, blurb: str, body: str, image: str, backgroundImage: str, ctaLabel: str, ctaHref: str, featuredOnly: bool, items: list({ question: str, answer: str }) }),
    }),
  },
  seo: {
    titlePattern: str, defaultDescription: str, defaultImage: str, jobTitle: str, knowsAbout: list(str),
    googleVerification: str, analyticsId: str, robotsTxt: str, blockAiTraining: bool,
    redirects: list({ from: str, to: str }),
  },
};

export const DOC_KEYS = Object.keys(SCHEMAS);
export const BLOCK_TYPES = ['hero', 'about', 'experience', 'education', 'certifications', 'projects', 'contact', 'faq', 'text', 'blog'];
// Folders the published site or the host already use.
const RESERVED_SLUGS = ['api', 'assets', 'site-assets', 'uploads', 'projects-assets', 'cgi-bin', '404'];
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export class ContentError extends Error {}

export function slugify(text) {
  return String(text ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}

function coerce(schema, value) {
  if (schema === str) return typeof value === 'string' ? value : value == null ? '' : String(value);
  if (schema === bool) return Boolean(value);
  if (schema.list) {
    const items = Array.isArray(value) ? value.map((v) => coerce(schema.list, v)) : [];
    // Blank lines typed into a list of strings are dropped.
    return schema.list === str ? items.map((s) => s.trim()).filter(Boolean) : items;
  }
  const source = value && typeof value === 'object' ? value : {};
  return Object.fromEntries(Object.entries(schema).map(([key, child]) => [key, coerce(child, source[key])]));
}

function uniqueSlug(base, taken) {
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  taken.add(slug);
  return slug;
}

// An id stays with an item when its address changes. It is derived from the
// first address so converting the same content twice gives the same result.
function assignIds(items) {
  const taken = new Set(items.map((i) => i.id).filter(Boolean));
  for (const item of items) item.id ||= uniqueSlug(item.slug || 'home', taken);
}

function checkSeo(seo) {
  if (seo.analyticsId && !/^(G|GTM)-[A-Z0-9]+$/.test(seo.analyticsId)) throw new ContentError('An Analytics ID looks like G-XXXXXXXXXX or GTM-XXXXXXXX.');
  for (const redirect of seo.redirects) {
    const from = redirect.from.trim().replace(/\/*$/, '/');
    const first = from.split('/')[1];
    if (!/^\/([a-z0-9-]+\/)+$/.test(from) || RESERVED_SLUGS.includes(first)) {
      throw new ContentError(`Redirect from "${redirect.from}": use an old page address such as /old-page/.`);
    }
    if (!/^(\/(?!\/)|https:\/\/)/.test(redirect.to.trim())) throw new ContentError(`Redirect to "${redirect.to}": use /a-page/ or an https:// address.`);
    redirect.from = from;
    redirect.to = redirect.to.trim();
  }
}

function checkPages(pages) {
  const seen = new Set();
  for (const page of pages) {
    if (!page.title.trim()) throw new ContentError('Every page needs a title.');
    const { slug } = page;
    if (slug && (!SLUG.test(slug) || RESERVED_SLUGS.includes(slug))) {
      throw new ContentError(`"${slug}" can't be used as a page address. Use lowercase letters, numbers and hyphens.`);
    }
    if (seen.has(slug)) throw new ContentError(`Two pages have the address "/${slug}".`);
    seen.add(slug);
    const bad = page.blocks.find((b) => !BLOCK_TYPES.includes(b.type));
    if (bad) throw new ContentError(`Unknown block type "${bad.type}".`);
  }
  if (!seen.has('')) throw new ContentError('One page must have an empty address: it is the home page.');
}

export function normalize(key, data) {
  if (!Object.hasOwn(SCHEMAS, key)) throw new ContentError(`Unknown content "${key}".`);
  const doc = coerce(SCHEMAS[key], data);

  if (key === 'projects') {
    const taken = new Set();
    for (const project of doc.items) {
      if (!project.name.trim()) throw new ContentError('Every project needs a name.');
      project.slug = uniqueSlug(slugify(project.slug || project.name) || 'project', taken);
    }
    assignIds(doc.items);
  }
  if (key === 'blog') {
    const taken = new Set();
    for (const post of doc.items) {
      if (!post.title.trim()) throw new ContentError('Every post needs a title.');
      post.slug = uniqueSlug(slugify(post.slug || post.title) || 'post', taken);
      if (post.date && !/^\d{4}-\d{2}-\d{2}$/.test(post.date)) throw new ContentError(`"${post.title}": write the date as YYYY-MM-DD.`);
    }
    assignIds(doc.items);
  }
  if (key === 'pages') {
    checkPages(doc.items);
    assignIds(doc.items);
  }
  if (key === 'seo') checkSeo(doc);
  return doc;
}
