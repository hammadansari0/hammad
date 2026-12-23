// Server entry. Turns published content into the HTML files of the site.
// The API imports the built version of this (web-build/server/render.mjs),
// so it must stay a pure function: content in, strings out.
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import { readingMinutes } from './Component/Blog/format';
import { PLAY_PAGES, playHtml } from './playPages';

const pathOf = (page) => (page.slug ? `/${page.slug}/` : '/');

function siteModel(content) {
  const pages = (content.pages?.items ?? [])
    .filter((p) => p.visible !== false)
    .map((p) => ({ ...p, path: pathOf(p), blocks: (p.blocks ?? []).filter((b) => !b.hidden) }));
  const listing = pages.find((p) => p.blocks.some((b) => b.type === 'projects' && !b.featuredOnly));
  // Phone and location are for the CV only and never go on the public site.
  const { phone: _phone, location: _location, ...profile } = content.profile ?? {};

  const listed = pages.filter((p) => !p.unlisted);
  const blog = pages.find((p) => p.blocks.some((b) => b.type === 'blog'));
  const posts = blog
    ? (content.blog?.items ?? []).filter((p) => !p.hidden).sort((a, b) => String(b.date).localeCompare(String(a.date)))
    : [];

  return {
    pages,
    profile,
    nav: listed.filter((p) => !p.inFooter).map((p) => ({ title: p.title, path: p.path })),
    footerLinks: listed.filter((p) => p.inFooter).map((p) => ({ title: p.title, path: p.path })),
    projectsPath: listing?.path ?? null,
    projects: listing ? (content.projects?.items ?? []) : [],
    blogPath: blog?.path ?? null,
    posts,
  };
}

// A GTM- container is loaded by gtm.js and carries its own settings; a G-
// measurement ID uses gtag.js and has to be configured here.
function analyticsTags(id) {
  const tagManager = id.startsWith('GTM-');
  const src = `https://www.googletagmanager.com/${tagManager ? 'gtm.js' : 'gtag/js'}?id=${id}`;
  const config = tagManager ? '' : `;gtag('config','${id}')`;
  return `<script async src="${src}"></script>\n<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date())${config}</script>`;
}

function routes(model) {
  return [
    ...model.pages.map((page) => ({ path: page.path, type: 'page', page })),
    ...model.projects.map((project) => ({ path: `/projects/${project.slug}/`, type: 'project', project })),
    ...model.posts.map((post) => ({ path: `/blog/${post.slug}/`, type: 'post', post })),
  ];
}

// Only what this page shows is embedded in it, so hidden content stays private.
function pageData(content, model, route, options) {
  const data = {
    base: options.base ?? '',
    apiBase: options.apiBase ?? '',
    preview: Boolean(options.preview),
    settings: content.settings ?? {},
    nav: model.nav,
    footerLinks: model.footerLinks,
    cvUrl: content.cvUrl ?? null,
    profile: model.profile,
    projectsPath: model.projectsPath,
    page: { type: route.type, path: route.path, blocks: route.page?.blocks ?? [] },
  };
  if (route.project) data.project = route.project;
  if (route.post) {
    data.post = { ...route.post, minutes: readingMinutes(route.post.body) };
    data.blogPath = model.blogPath;
  }
  for (const { type } of route.page?.blocks ?? []) {
    if (type === 'projects') data.projects = content.projects;
    // Cards only: each article's text is on its own page.
    if (type === 'blog') {
      data.posts = model.posts.map(({ slug, title, date, summary, image, tags, body }) => ({ slug, title, date, summary, image, tags, minutes: readingMinutes(body) }));
    }
    if (type === 'about') data.skills = content.skills;
    if (['experience', 'education', 'certifications'].includes(type)) data[type] = content[type];
  }
  return data;
}

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function clip(text, max = 160) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

// JSON inside a script tag: "<" is escaped so content can't close it early.
const scriptJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

const TITLE_MAX = 65;

// What a route says about itself to search engines and link previews.
function pageMeta(content, route) {
  const { name = '', headline = '', tagline = '', summary = '', photo } = content.profile ?? {};
  const seo = content.seo ?? {};
  const item = route.post ?? route.project ?? route.page;
  const isHome = route.type === 'page' && !route.page.slug;
  const label = route.post?.title ?? route.project?.name ?? route.page?.title;

  const pattern = seo.titlePattern?.includes('%page%') ? seo.titlePattern : `%page% | ${name}`;
  // Search results cut titles off at about this length, so long ones lose the
  // site name (or the home page the later parts of the headline).
  const fits = (full, short) => (full.length <= TITLE_MAX ? full : short);
  const automatic = isHome
    ? fits([name, headline].filter(Boolean).join(' | '), [name, headline.split('|')[0].trim()].filter(Boolean).join(' | '))
    : fits(pattern.replace('%page%', () => label), label);
  const title = item.seoTitle || automatic;
  const own = route.post
    ? route.post.summary
    : route.project
      ? route.project.summary || route.project.description
      : isHome
        ? tagline
        : route.page.blocks.some((b) => b.type === 'contact')
          ? `Contact ${name} about web development work, freelance projects or collaboration. Send a message and get a reply by email.`
          : '';
  const description = clip(item.metaDescription || own || seo.defaultDescription || summary);
  return { title, label, description, image: item.shareImage || route.post?.image || route.project?.image || seo.defaultImage || photo };
}

// schema.org data: who this is, and what each page holds.
function structuredData(content, model, route, meta, siteUrl) {
  const profile = content.profile ?? {};
  const seo = content.seo ?? {};
  const abs = (value) => (value ? new URL(value, siteUrl).href : undefined);
  const url = siteUrl + route.path;
  const personId = `${siteUrl}/#person`;
  const sameAs = (profile.links ?? []).filter((l) => !['mail', 'whatsapp'].includes(l.platform)).map((l) => l.url);

  const graph = [
    {
      '@type': 'Person',
      '@id': personId,
      name: profile.name,
      url: `${siteUrl}/`,
      image: abs(profile.photo),
      jobTitle: seo.jobTitle || profile.headline || undefined,
      description: profile.summary || undefined,
      email: profile.email || undefined,
      sameAs: sameAs.length ? sameAs : undefined,
      knowsAbout: seo.knowsAbout?.length ? seo.knowsAbout : content.skills?.groups?.[0]?.skills,
    },
    { '@type': 'WebSite', '@id': `${siteUrl}/#website`, url: `${siteUrl}/`, name: profile.name, publisher: { '@id': personId } },
  ];

  if (route.path !== '/') {
    const trail = [{ name: 'Home', path: '/' }];
    if (route.project) trail.push({ name: 'Projects', path: model.projectsPath });
    if (route.post) trail.push({ name: 'Blog', path: model.blogPath });
    trail.push({ name: meta.label, path: route.path });
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: siteUrl + t.path })),
    });
  }
  if (route.project) {
    const p = route.project;
    graph.push({
      '@type': 'CreativeWork',
      name: p.name,
      url,
      description: p.summary || p.description || undefined,
      image: abs(p.image),
      keywords: p.tech?.length ? p.tech.join(', ') : undefined,
      sameAs: [p.liveUrl, p.githubUrl].filter(Boolean),
      author: { '@id': personId },
    });
  }
  if (route.post) {
    const p = route.post;
    graph.push({
      '@type': 'BlogPosting',
      headline: p.title,
      url,
      description: p.summary || undefined,
      image: abs(p.image || profile.photo),
      datePublished: p.date || undefined,
      keywords: p.tags?.length ? p.tags.join(', ') : undefined,
      author: { '@id': personId },
      publisher: { '@id': personId },
    });
  }
  const blocks = route.page?.blocks ?? [];
  if (blocks.some((b) => b.type === 'about')) graph.push({ '@type': 'ProfilePage', url, mainEntity: { '@id': personId } });
  const questions = blocks.filter((b) => b.type === 'faq').flatMap((b) => b.items ?? []).filter((q) => q.question && q.answer);
  if (questions.length) {
    graph.push({
      '@type': 'FAQPage',
      url,
      mainEntity: questions.map((q) => ({ '@type': 'Question', name: q.question, acceptedAnswer: { '@type': 'Answer', text: q.answer } })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

function headTags(content, model, route, options) {
  const { siteUrl, preview } = options;
  const seo = content.seo ?? {};
  if (route.type === 'notFound') {
    return `<title>Page not found | ${escapeHtml(content.profile?.name)}</title>\n<meta name="robots" content="noindex">`;
  }

  const info = pageMeta(content, route);
  const item = route.post ?? route.project ?? route.page;
  const url = item.canonical || siteUrl + route.path;
  const meta = (attr, key, value) => (value ? `<meta ${attr}="${key}" content="${escapeHtml(value)}">` : '');
  const shareTitle = item.shareTitle || info.title;
  const shareDescription = item.shareDescription || info.description;
  // The ID is checked here as well as on save, because it goes into a script.
  const analytics = !preview && /^(G|GTM)-[A-Z0-9]+$/.test(seo.analyticsId ?? '') ? seo.analyticsId : null;

  return [
    `<title>${escapeHtml(info.title)}</title>`,
    meta('name', 'description', info.description),
    item.noindex ? '<meta name="robots" content="noindex">' : '',
    `<link rel="canonical" href="${escapeHtml(url)}">`,
    meta('name', 'google-site-verification', seo.googleVerification),
    meta('property', 'og:type', route.post ? 'article' : 'website'),
    meta('property', 'og:title', shareTitle),
    meta('property', 'og:description', shareDescription),
    meta('property', 'og:url', url),
    meta('property', 'og:image', info.image && new URL(info.image, siteUrl).href),
    meta('name', 'twitter:card', info.image ? 'summary_large_image' : 'summary'),
    `<script type="application/ld+json">${scriptJson(structuredData(content, model, route, info, siteUrl))}</script>`,
    analytics ? analyticsTags(analytics) : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function robotsTxt(seo, siteUrl) {
  const lines = [seo.robotsTxt?.trim() || 'User-agent: *\nAllow: /'];
  if (seo.blockAiTraining) {
    // Training crawlers only; the ones that fetch pages to answer a search stay allowed.
    lines.push(...['GPTBot', 'ClaudeBot', 'Google-Extended', 'CCBot'].map((bot) => `User-agent: ${bot}\nDisallow: /`));
  }
  lines.push(`Sitemap: ${siteUrl}/sitemap.xml`);
  return `${lines.join('\n\n')}\n`;
}

// A plain-text summary of the site for AI tools (llmstxt.org).
function llmsTxt(content, model, all, siteUrl) {
  const { name = '', headline = '', summary = '' } = model.profile;
  const lines = all
    .filter((r) => !(r.post ?? r.project ?? r.page).noindex)
    .map((r) => {
      const info = pageMeta(content, r);
      return `- [${info.label}](${siteUrl}${r.path}): ${info.description}`;
    });
  return [`# ${name}`, headline && `> ${headline}`, summary, '## Pages', lines.join('\n')].filter(Boolean).join('\n\n') + '\n';
}

// Static hosting can't send a 301, but search engines treat an instant
// refresh with a canonical link the same way.
const redirectPage = (to) =>
  `<!doctype html>\n<html lang="en"><head><meta charset="UTF-8"><title>Moved</title><meta http-equiv="refresh" content="0; url=${escapeHtml(to)}"><link rel="canonical" href="${escapeHtml(to)}"></head><body><a href="${escapeHtml(to)}">This page has moved.</a></body></html>\n`;

function renderHtml(content, model, route, options) {
  const data = pageData(content, model, route, options);
  const app = renderToString(
    <StrictMode>
      <App data={data} />
    </StrictMode>
  );
  const json = scriptJson(data);
  // Replacer functions: "$" in content must not be treated as a pattern.
  return options.template
    .replace('<!--head-->', () => headTags(content, model, route, options))
    .replace('<!--app-->', () => app)
    .replace('<!--data-->', () => `<script id="site-data" type="application/json">${json}</script>`);
}

const NOT_FOUND = { path: '/404.html', type: 'notFound' };

// A CMS page at the same address takes over from the built-in games page.
const playPages = (model) => PLAY_PAGES.filter((p) => !model.pages.some((page) => page.path === p.path));

function renderPlay(content, page, { siteUrl, preview }) {
  const id = content.seo?.analyticsId ?? '';
  const extra = !preview && /^(G|GTM)-[A-Z0-9]+$/.test(id) ? analyticsTags(id) : '';
  return playHtml(page, { siteUrl, author: content.profile?.name ?? '', extra });
}

// One URL, for preview and local development.
export function renderRoute(content, path, options) {
  const model = siteModel(content);
  const wanted = path.endsWith('/') ? path : `${path}/`;
  const route = routes(model).find((r) => r.path === wanted);
  const play = !route && playPages(model).find((p) => p.path === wanted);
  if (play) return { status: 200, html: renderPlay(content, play, options) };
  return { status: route ? 200 : 404, html: renderHtml(content, model, route ?? NOT_FOUND, options) };
}

export function routeData(content, path) {
  const model = siteModel(content);
  const wanted = path.endsWith('/') ? path : `${path}/`;
  return pageData(content, model, routes(model).find((r) => r.path === wanted) ?? NOT_FOUND, {});
}

// Every file of the site except the built assets: { 'about/index.html': '...' }
export function renderSite(content, options) {
  const model = siteModel(content);
  const all = routes(model);
  const files = {};
  for (const route of all) {
    files[`${route.path.slice(1)}index.html`] = renderHtml(content, model, route, options);
  }
  for (const page of playPages(model)) files[`${page.path.slice(1)}index.html`] = renderPlay(content, page, options);
  files['404.html'] = renderHtml(content, model, NOT_FOUND, options);
  files['sitemap.xml'] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...all
      .filter((r) => !(r.post ?? r.project ?? r.page).noindex && !(r.post ?? r.project ?? r.page).hideFromSitemap)
      .map((r) => `  <url><loc>${escapeHtml(options.siteUrl + r.path)}</loc>${/^\d{4}-\d{2}-\d{2}$/.test(r.post?.date) ? `<lastmod>${r.post.date}</lastmod>` : ''}</url>`),
    ...playPages(model).map((p) => `  <url><loc>${escapeHtml(options.siteUrl + p.path)}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
  files['robots.txt'] = robotsTxt(content.seo ?? {}, options.siteUrl);
  const games = playPages(model).map((p) => `- [${p.heading}](${options.siteUrl}${p.path}): ${p.description}`);
  files['llms.txt'] = llmsTxt(content, model, all, options.siteUrl) + (games.length ? `\n## Games\n\n${games.join('\n')}\n` : '');
  for (const { from, to } of content.seo?.redirects ?? []) {
    const file = `${from.slice(1)}index.html`;
    // A real page at that address wins.
    if (/^\/([a-z0-9-]+\/)+$/.test(from) && !files[file]) files[file] = redirectPage(to);
  }
  return files;
}
