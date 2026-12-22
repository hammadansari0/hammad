// Checks the rendered site for common search and answer-engine problems.
// Works on the finished HTML, so it sees exactly what a crawler would.

const decode = (s = '') => s.replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const pick = (html, re) => decode(html.match(re)?.[1]);
const LARGE_IMAGE = 300 * 1024;

const pathOf = (file) => `/${file.replace(/index\.html$/, '')}`;

export function analyze(files, { imageSizes = {} } = {}) {
  const pages = Object.entries(files)
    .filter(([file, html]) => file.endsWith('index.html') && !html.includes('http-equiv="refresh"'))
    .map(([file, html]) => {
      const main = html.match(/<main[^>]*>([\s\S]*)<\/main>/)?.[1] ?? '';
      return {
        path: pathOf(file),
        html,
        main,
        title: pick(html, /<title>([^<]*)<\/title>/),
        description: pick(html, /<meta name="description" content="([^"]*)"/),
        image: pick(html, /<meta property="og:image" content="([^"]*)"/),
        noindex: /<meta name="robots" content="noindex/.test(html),
        words: main.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length,
      };
    });

  const known = new Set(Object.keys(files).filter((f) => f.endsWith('index.html')).map(pathOf));
  const repeated = (key, value) => value && pages.filter((p) => p[key] === value).length > 1;

  const report = pages.map((p) => {
    const issues = [];
    if (p.title.length < 15) issues.push('Title is very short.');
    if (p.title.length > 60) issues.push(`Title is ${p.title.length} characters; Google usually cuts after about 60.`);
    if (!p.description) issues.push('No description.');
    else if (p.description.length < 70) issues.push('Description is short; aim for 70 to 160 characters.');
    if (repeated('title', p.title)) issues.push('Another page has the same title.');
    if (repeated('description', p.description)) issues.push('Another page has the same description.');
    const h1 = p.html.match(/<h1[\s>]/g)?.length ?? 0;
    if (h1 !== 1) issues.push(`${h1} main headings (h1); there should be one.`);
    if (/<img(?![^>]*\salt="[^"]+")[^>]*>/.test(p.html)) issues.push('An image has no alt text.');
    if (p.words < 100) issues.push(`Only ${p.words} words; search and AI answers have little to use.`);
    for (const [, href] of p.html.matchAll(/<a [^>]*href="(\/[^"#?]*)"/g)) {
      const target = href.endsWith('/') ? href : `${href}/`;
      if (!known.has(target) && !href.startsWith('/uploads/')) issues.push(`Broken link: ${href}`);
    }
    for (const [name, size] of Object.entries(imageSizes)) {
      if (size > LARGE_IMAGE && p.html.includes(name)) issues.push(`Large image (${Math.round(size / 1024)} KB): ${name}`);
    }
    if (p.noindex) issues.push('Set to stay out of search results (noindex).');
    const { path, title, description, image } = p;
    return { path, title, description, image, issues: [...new Set(issues)] };
  });

  const site = [];
  const robots = files['robots.txt'] ?? '';
  if (/User-agent: \*\s*\nDisallow: \/\s*(\n|$)/i.test(robots)) site.push('robots.txt blocks every search engine from the whole site.');
  if (!pages.some((p) => p.html.includes('"FAQPage"'))) {
    site.push('No questions and answers yet. Add a "Questions and answers" block to give answer engines direct answers.');
  }
  if (!pages.some((p) => p.html.includes('"sameAs"'))) site.push('No profile links in your structured data. Add them under Content → Profile.');
  return { site, pages: report };
}
