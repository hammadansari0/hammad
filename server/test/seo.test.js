import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/content/health.js';
import { redirectsAfterMove } from '../src/content/redirects.js';
import { normalize } from '../src/content/schema.js';

const pages = (slug) => ({ items: [{ title: 'Home', slug: '' }, { title: 'P', slug }] });

test('a renamed page keeps its id and gets a redirect', () => {
  const before = normalize('pages', pages('first'));
  const renamed = structuredClone(before);
  renamed.items[1].slug = 'second';
  const after = normalize('pages', renamed);
  assert.equal(after.items[1].id, 'first');
  assert.deepEqual(redirectsAfterMove({ pages: before }, { pages: after, seo: { redirects: [] } }), [{ from: '/first/', to: '/second/' }]);

  // Renamed again: the older redirect goes straight to the newest address.
  const again = structuredClone(after);
  again.items[1].slug = 'third';
  assert.deepEqual(
    redirectsAfterMove({ pages: after }, { pages: again, seo: { redirects: [{ from: '/first/', to: '/second/' }] } }),
    [{ from: '/first/', to: '/third/' }, { from: '/second/', to: '/third/' }]
  );
});

test('unsafe redirects and analytics IDs are refused', () => {
  for (const redirect of [{ from: '/../x', to: '/a/' }, { from: '/uploads/', to: '/a/' }, { from: '/a/', to: 'javascript:1' }, { from: '/a/', to: '//evil.test' }]) {
    assert.throws(() => normalize('seo', { redirects: [redirect] }), /Redirect/, JSON.stringify(redirect));
  }
  assert.throws(() => normalize('seo', { analyticsId: "G-X');alert(1)//" }), /Analytics ID/);
  assert.equal(normalize('seo', { redirects: [{ from: '/old', to: '/new/' }] }).redirects[0].from, '/old/');
});

test('health check reports real problems', () => {
  const report = analyze({
    'index.html': '<title>Hi</title><main><h1>a</h1><img src="/uploads/big.png"><a href="/gone/">x</a></main>',
    'robots.txt': 'User-agent: *\nDisallow: /\n',
  }, { imageSizes: { 'big.png': 900_000 } });
  const issues = report.pages[0].issues.join(' ');
  for (const expected of ['very short', 'No description', 'alt text', 'Broken link: /gone/', 'Large image']) assert.ok(issues.includes(expected), expected);
  assert.ok(report.site.some((s) => s.includes('blocks every search engine')));
});
