// One-time conversion of the old section-based content into documents.
import { normalize, slugify } from './schema.js';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function parsePoint(text) {
  const match = text.trim().match(/^(?:([A-Za-z]{3,})\.?\s+)?(\d{4})$/);
  if (!match) return null;
  if (!match[1]) return match[2];
  const month = MONTHS.indexOf(match[1].slice(0, 3).toLowerCase());
  return month < 0 ? null : `${match[2]}-${String(month + 1).padStart(2, '0')}`;
}

// "Apr 2025 – May 2025" -> { start: '2025-04', end: '2025-05' }. Anything that
// can't be read exactly is kept as typed, in `duration`.
export function parseDuration(text = '') {
  const parts = String(text).split(/\s*[–—]\s*|\s+-\s+|\s+to\s+/);
  if (parts.length === 2) {
    const start = parsePoint(parts[0]);
    const current = /^(present|current|now)$/i.test(parts[1].trim());
    const end = current ? '' : parsePoint(parts[1]);
    if (start && (current || end)) return { start, end, current, duration: '' };
  }
  return { start: '', end: '', current: false, duration: String(text) };
}

export function sectionsToDocs(sections, settings = {}) {
  const sorted = [...sections].sort((a, b) => a.sortOrder - b.sortOrder);
  const of = (type) => sorted.find((s) => s.type === type);
  const content = (type) => of(type)?.content ?? {};
  const visible = (type) => Boolean(of(type)?.isVisible);

  const home = content('home');
  const about = content('about');
  const contact = content('contact');

  // The old site kept three separate link lists; merge them, first one wins.
  const links = new Map();
  for (const link of [...(settings?.socialLinks ?? []), ...(home.socialLinks ?? []), ...(contact.socialLinks ?? [])]) {
    if (link?.platform && link.url && !links.has(link.platform)) links.set(link.platform, link);
  }

  const projects = normalize('projects', {
    items: (content('projects').items ?? []).map((p) => ({ ...p, summary: p.description, description: p.description })),
  });

  const block = (type, extra = {}) => ({ type, hidden: !visible(type === 'hero' ? 'home' : type), ...extra });
  const page = (title, slug, blocks) => ({ title, slug, blocks, visible: blocks.some((b) => !b.hidden) });

  const pages = [
    {
      ...page(of('home')?.title ?? 'Home', '', [
        block('hero', { ctaLabel: home.ctaLabel, ctaHref: '/contact/' }),
        { ...block('projects', { heading: content('projects').heading ?? 'Projects', featuredOnly: true }) },
      ]),
      visible: true,
    },
    page(of('about')?.title ?? 'About', 'about', [
      block('about', { heading: about.heading ?? 'About Me' }),
      { type: 'certifications', heading: 'Certifications', hidden: false },
    ]),
    page('Experience', 'experience', [
      block('experience', { heading: content('experience').heading ?? 'Work Experience', backgroundImage: content('experience').backgroundImage }),
      block('education', { heading: content('education').heading ?? 'Education', backgroundImage: content('education').backgroundImage }),
    ]),
    page(of('projects')?.title ?? 'Projects', 'projects', [
      block('projects', { heading: content('projects').heading ?? 'Projects' }),
    ]),
    page(of('contact')?.title ?? 'Contact', 'contact', [
      block('contact', { heading: contact.heading ?? 'Contact Me', blurb: contact.blurb }),
    ]),
  ];

  // Hand-made sections each become a page of their own, before Contact.
  const taken = new Set(pages.map((p) => p.slug));
  for (const section of sorted.filter((s) => s.type === 'custom')) {
    let slug = slugify(section.title) || 'page';
    while (taken.has(slug)) slug = `${slug}-page`;
    taken.add(slug);
    pages.splice(-1, 0, {
      title: section.title,
      slug,
      visible: Boolean(section.isVisible),
      blocks: [{ type: 'text', heading: section.content?.heading, body: section.content?.body, image: section.content?.image }],
    });
  }

  return {
    profile: normalize('profile', {
      name: home.name,
      greeting: home.greetingTyped,
      headline: about.subheading,
      tagline: home.tagline,
      summary: about.bio,
      email: links.get('mail')?.url.replace(/^mailto:/, ''),
      photo: home.profileImage,
      heroImage: home.backgroundImage,
      links: [...links.values()],
    }),
    experience: normalize('experience', {
      items: (content('experience').items ?? []).map((i) => ({ ...i, ...parseDuration(i.duration) })),
    }),
    education: normalize('education', {
      items: (content('education').items ?? []).map((i) => ({ ...i, grade: i.gpa, ...parseDuration(i.duration) })),
    }),
    projects,
    skills: normalize('skills', { groups: about.skillGroups }),
    certifications: normalize('certifications', {}),
    seo: normalize('seo', {}),
    pages: normalize('pages', { items: pages }),
  };
}

const parse = (value) => (typeof value === 'string' ? JSON.parse(value) : value);

// Runs after the schema migrations; does nothing once content_docs has rows.
export async function importSections(connection) {
  const [[{ count }]] = await connection.query('SELECT COUNT(*) AS count FROM content_docs');
  if (Number(count) > 0) return false;

  const [rows] = await connection.query(
    `SELECT s.type, s.title, s.sort_order AS sortOrder, s.is_visible AS isVisible, sc.content, sc.draft_content AS draftContent
     FROM sections s JOIN section_content sc ON sc.section_id = s.id`
  );
  if (!rows.length) return false;

  const [settingsRows] = await connection.query('SELECT content FROM site_settings WHERE id = 1');
  const settings = parse(settingsRows[0]?.content) ?? {};
  const published = sectionsToDocs(rows.map((r) => ({ ...r, content: parse(r.content) })), settings);
  // Unpublished section edits stay unpublished.
  const drafts = sectionsToDocs(rows.map((r) => ({ ...r, content: parse(r.draftContent ?? r.content) })), settings);

  await connection.beginTransaction();
  for (const [key, doc] of Object.entries(published)) {
    const json = JSON.stringify(doc);
    const draft = JSON.stringify(drafts[key]);
    await connection.execute('INSERT INTO content_docs (doc_key, published, draft) VALUES (?, ?, ?)', [
      key,
      json,
      draft === json ? null : draft,
    ]);
  }
  await connection.commit();
  return true;
}
