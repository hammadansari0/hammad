import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { renderSite, renderRoute } = await import('../../web-build/server/render.mjs');
const template = fs.readFileSync(new URL('../../web-build/client/index.html', import.meta.url), 'utf8');
const options = { template, siteUrl: 'https://example.test' };

const content = {
  profile: { name: 'A <Person> $&', headline: 'Dev', summary: 'Summary', phone: '+000-SECRET', location: 'SECRET-TOWN', links: [] },
  experience: { items: [{ company: 'HIDDEN-CO', bullets: [] }] },
  skills: { groups: [{ label: 'Tech', skills: ['JS'] }] },
  projects: { items: [{ slug: 'one', name: 'Project One', summary: 'Short', description: '</script><b>long</b>', tech: [] }] },
  settings: {},
  pages: {
    items: [
      { title: 'Home', slug: '', visible: true, blocks: [{ type: 'hero' }] },
      { title: 'About', slug: 'about', visible: true, blocks: [{ type: 'about', heading: 'About Me' }] },
      { title: 'Work', slug: 'projects', visible: true, blocks: [{ type: 'projects', heading: 'Projects' }] },
      { title: 'Experience', slug: 'experience', visible: false, blocks: [{ type: 'experience', heading: 'X' }] },
    ],
  },
};

const files = renderSite(content, options);

test('footer pages are published and linked from the footer, not the menu', () => {
  const pages = { items: [...content.pages.items, { title: 'Privacy Policy', slug: 'privacy', visible: true, inFooter: true, blocks: [{ type: 'text', heading: 'Privacy', body: 'Intro\n\n## Part\n\nSee https://example.com/x.' }] }] };
  const out = renderSite({ ...content, pages }, options);
  assert.equal(out['index.html'].match(/href="\/privacy\/"/g)?.length, 1);
  assert.match(out['privacy/index.html'], /<h2[^>]*>Part<\/h2>/);
  assert.match(out['privacy/index.html'], /href="https:\/\/example\.com\/x"/);
});

test('an unlisted page is published but nothing links to it', () => {
  const pages = { items: [...content.pages.items, { title: 'Terms', slug: 'terms', visible: true, inFooter: true, unlisted: true, blocks: [{ type: 'text', heading: 'Terms', body: 'Text' }] }] };
  const out = renderSite({ ...content, pages }, options);
  assert.ok(out['terms/index.html']);
  for (const name of ['index.html', 'about/index.html']) assert.doesNotMatch(out[name], /href="\/terms\/"/);
});

test('a Tag Manager ID loads gtm.js on published pages only', () => {
  const custom = { ...content, seo: { analyticsId: 'GTM-ABC123' } };
  const html = renderSite(custom, options)['index.html'];
  assert.match(html, /googletagmanager\.com\/gtm\.js\?id=GTM-ABC123/);
  assert.doesNotMatch(html, /gtag\('config'/);
  assert.doesNotMatch(renderRoute(custom, '/', { ...options, preview: true }).html, /googletagmanager/);
});

test('blog posts get their own page, card and article data', () => {
  const custom = { ...content, pages: { items: [...content.pages.items, { title: 'Blog', slug: 'blog', visible: true, blocks: [{ type: 'blog', heading: 'Blog' }] }] } };
  custom.blog = { items: [
    { slug: 'hello', title: 'Hello', date: '2026-12-22', summary: 'Sum', body: 'BODY-TEXT [docs](https://example.com/d)\n\n- one\n- two', tags: [] },
    { slug: 'secret', title: 'HIDDEN-POST', hidden: true, body: 'x', tags: [] },
  ] };
  const out = renderSite(custom, options);
  assert.match(out['blog/index.html'], /href="\/blog\/hello\/"/);
  assert.doesNotMatch(out['blog/index.html'], /BODY-TEXT/);
  assert.match(out['blog/hello/index.html'], /<a href="https:\/\/example\.com\/d"[^>]*>docs<\/a>/);
  assert.match(out['blog/hello/index.html'], /<li>one<\/li>/);
  assert.match(out['blog/hello/index.html'], /"@type":"BlogPosting"/);
  assert.match(out['sitemap.xml'], /\/blog\/hello\//);
  assert.doesNotMatch(Object.values(out).join(''), /HIDDEN-POST/);
});

test('the games are linked from the site and have their own indexed pages', () => {
  assert.match(files['index.html'], /href="\/play\/"/);
  assert.doesNotMatch(files['index.html'], /href="\/play\/[a-z]/);
  assert.match(files['about/index.html'], /href="\/play\/"/);
  assert.match(files['sitemap.xml'], /\/play\/dots-and-boxes\//);
  const page = files['play/tic-tac-toe/index.html'];
  assert.equal(page.match(/<h1[\s>]/g)?.length, 1);
  assert.match(page, /data-host="tictactoe"/);
  assert.doesNotMatch(page, /data-host="dots"/);
  assert.match(page, /data-solo="tictactoe"/);
  assert.equal(renderRoute(content, '/play', options).status, 200);
  for (const game of ['chess', 'reversi', 'connect4', 'dots', 'tictactoe']) {
    assert.match(files['play/index.html'], new RegExp(`data-solo="${game}"`));
    assert.match(files['play/index.html'], new RegExp(`data-host="${game}"`));
  }
});

test('each visible page and project becomes a file', () => {
  assert.deepEqual(Object.keys(files).sort(), [
    '404.html', 'about/index.html', 'index.html', 'llms.txt', 'play/chess/index.html', 'play/connect-four/index.html',
    'play/dots-and-boxes/index.html', 'play/index.html', 'play/reversi/index.html', 'play/tic-tac-toe/index.html',
    'projects/index.html', 'projects/one/index.html', 'robots.txt', 'sitemap.xml',
  ]);
  assert.match(files['sitemap.xml'], /<loc>https:\/\/example\.test\/projects\/one\/<\/loc>/);
});

test('content is in the HTML, with one h1 and its own title', () => {
  for (const name of ['index.html', 'about/index.html', 'projects/index.html', 'projects/one/index.html', '404.html']) {
    assert.equal(files[name].match(/<h1[\s>]/g)?.length, 1, `h1 count in ${name}`);
  }
  assert.match(files['about/index.html'], /<title>About \| A &lt;Person&gt; \$&amp;<\/title>/);
  assert.match(files['about/index.html'], /<link rel="canonical" href="https:\/\/example\.test\/about\/">/);
  assert.match(files['projects/index.html'], /href="\/projects\/one\/"/);
});

test('private and hidden content is nowhere in the output', () => {
  const everything = Object.values(files).join('\n');
  assert.doesNotMatch(everything, /SECRET|HIDDEN-CO/);
  assert.doesNotMatch(files['projects/one/index.html'], /<\/script><b>/);
});

test('preview keeps links inside the preview and reports unknown pages', () => {
  const preview = renderRoute(content, '/', { ...options, base: '/api/cms/preview', preview: true });
  assert.equal(preview.status, 200);
  assert.match(preview.html, /href="\/api\/cms\/preview\/about\/"/);
  assert.equal(renderRoute(content, '/experience', options).status, 404);
});

test('SEO settings, answers and redirects reach the output', () => {
  const custom = structuredClone(content);
  custom.seo = { analyticsId: 'G-ABC123', blockAiTraining: true, redirects: [{ from: '/old/', to: '/about/' }, { from: '/about/', to: '/' }] };
  custom.pages.items[1].noindex = true;
  custom.pages.items[2].seoTitle = 'My work';
  custom.pages.items[0].blocks.push({ type: 'faq', items: [{ question: 'What </script> do you do?', answer: 'Code.' }] });
  const out = renderSite(custom, options);

  assert.match(out['projects/index.html'], /<title>My work<\/title>/);
  assert.match(out['about/index.html'], /content="noindex"/);
  assert.doesNotMatch(out['sitemap.xml'], /about/);
  assert.match(out['old/index.html'], /url=\/about\//);
  assert.match(out['about/index.html'], /About Me/, 'a redirect never replaces a real page');
  assert.match(out['robots.txt'], /User-agent: GPTBot\nDisallow: \//);
  assert.match(out['index.html'], /gtag\/js\?id=G-ABC123/);
  const ld = JSON.parse(out['index.html'].match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.deepEqual(ld['@graph'].map((n) => n['@type']), ['Person', 'WebSite', 'FAQPage']);
  assert.doesNotMatch(renderRoute(custom, '/', { ...options, preview: true }).html, /googletagmanager/);
});
