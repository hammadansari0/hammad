// Turns the site's content plus one saved CV version into the plain list of
// things to print. Both the PDF and the DOCX are drawn from this.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const experienceKey = (e) => `${e.company}|${e.role}|${e.start}`;
export const educationKey = (e) => `${e.institution}|${e.degree}`;

function point(value) {
  const match = String(value ?? '').match(/^(\d{4})(?:-(\d{2}))?$/);
  if (!match) return value || '';
  const month = MONTHS[Number(match[2]) - 1];
  return month ? `${month} ${match[1]}` : match[1];
}

export function dates({ start, end, current, duration }) {
  if (!start) return duration || '';
  const to = current ? 'Present' : point(end);
  return to ? `${point(start)} – ${to}` : point(start);
}

// Current roles first, then newest first. Entries without a readable start date
// keep their order, last.
const newestFirst = (items) => [...items].sort((a, b) => Boolean(b.current) - Boolean(a.current) || String(b.start || '').localeCompare(String(a.start || '')));

const bare = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

export function buildCv(content, settings = {}) {
  const profile = content.profile ?? {};
  const out = new Set(settings.excluded ?? []);
  const links = (profile.links ?? []).filter((l) => !['mail', 'whatsapp', 'instagram'].includes(l.platform)).map((l) => bare(l.url));

  const projects = content.projects?.items ?? [];
  // An explicit list wins; otherwise the featured projects, or the first four.
  const featured = projects.filter((p) => p.featured);
  const chosen = settings.projects
    ? projects.filter((p) => settings.projects.includes(p.slug))
    : (featured.length ? featured : projects).slice(0, 4);

  return {
    name: profile.name ?? '',
    headline: settings.headline || profile.headline || '',
    contact: [
      profile.email,
      settings.includePhone !== false ? profile.phone : '',
      profile.location,
      ...links,
    ].filter(Boolean),
    summary: settings.summary || profile.summary || '',
    skills: (content.skills?.groups ?? [])
      .filter((g) => !out.has(`skills:${g.label}`) && g.skills.length)
      .map((g) => ({ label: g.label, text: g.skills.join(', ') })),
    experience: newestFirst(content.experience?.items ?? [])
      .filter((e) => !out.has(`experience:${experienceKey(e)}`))
      .map((e) => ({ title: e.role, org: [e.company, e.location].filter(Boolean).join(', '), dates: dates(e), bullets: e.bullets ?? [] })),
    projects: chosen.map((p) => ({
      title: p.name,
      org: (p.tech ?? []).join(', '),
      dates: '',
      bullets: [p.summary || p.description, [p.liveUrl, p.githubUrl].filter(Boolean).map(bare).join(' | ')].filter(Boolean),
    })),
    education: newestFirst(content.education?.items ?? [])
      .filter((e) => !out.has(`education:${educationKey(e)}`))
      .map((e) => ({ title: e.degree, org: e.institution, dates: dates(e), bullets: [e.grade, e.details].filter(Boolean) })),
    certifications: (content.certifications?.items ?? []).map((c) => [c.name, c.issuer, point(c.date)].filter(Boolean).join(', ')),
  };
}

// The CV as ordered lines: the single source of section order and headings.
export function cvBlocks(cv) {
  const blocks = [{ kind: 'name', text: cv.name }];
  if (cv.headline) blocks.push({ kind: 'headline', text: cv.headline });
  if (cv.contact.length) blocks.push({ kind: 'contact', text: cv.contact.join(' | ') });

  const section = (heading, body) => body.length && blocks.push({ kind: 'heading', text: heading }, ...body);
  const entries = (items) =>
    items.flatMap((i) => [
      { kind: 'entry', text: [i.title, i.org].filter(Boolean).join(' — ') },
      ...(i.dates ? [{ kind: 'dates', text: i.dates }] : []),
      ...i.bullets.map((text) => ({ kind: 'bullet', text })),
    ]);

  section('Summary', cv.summary ? [{ kind: 'text', text: cv.summary }] : []);
  section('Skills', cv.skills.map((s) => ({ kind: 'text', text: `${s.label}: ${s.text}` })));
  section('Experience', entries(cv.experience));
  section('Projects', entries(cv.projects));
  section('Education', entries(cv.education));
  section('Certifications', cv.certifications.map((text) => ({ kind: 'bullet', text })));
  return blocks;
}

const STOP = new Set(
  'the and for with you your our are will that this from have has not but all any can who what when work working experience team role job years year skills ability strong good knowledge including using use we us they their its into more other such about across within must should would plus etc per a an of to in on at is be as or by it'.split(' ')
);
const words = (text) => String(text).toLowerCase().match(/[a-z][a-z0-9+#.]*[a-z0-9+#]|[a-z]/g) ?? [];

// Plain word matching: words the job description repeats that the CV lacks.
export function missingKeywords(description, cv, limit = 25) {
  const have = new Set(words(cvBlocks(cv).map((b) => b.text).join(' ')));
  const count = new Map();
  for (const word of words(description)) {
    if (word.length > 1 && !STOP.has(word) && !have.has(word)) count.set(word, (count.get(word) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([word]) => word);
}
