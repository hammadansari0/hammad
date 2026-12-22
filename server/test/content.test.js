import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import './testEnv.js';
import { parseDuration, sectionsToDocs } from '../src/content/convert.js';
import { normalize } from '../src/content/schema.js';

const { writeSite } = await import('../src/content/publisher.js');

const section = (type, title, sortOrder, isVisible, content) => ({ type, title, sortOrder, isVisible, content });

test('dates are read when exact, and kept as typed otherwise', () => {
  assert.deepEqual(parseDuration('Apr 2025 – May 2025'), { start: '2025-04', end: '2025-05', current: false, duration: '' });
  assert.deepEqual(parseDuration('2021 - 2025'), { start: '2021', end: '2025', current: false, duration: '' });
  assert.deepEqual(parseDuration('Dec 2025 to Present'), { start: '2025-12', end: '', current: true, duration: '' });
  assert.equal(parseDuration('Summer 2024').duration, 'Summer 2024');
});

test('old sections become documents, keeping hidden content hidden', () => {
  const docs = sectionsToDocs(
    [
      section('home', 'Home', 1, 1, { name: 'A Person', ctaLabel: 'Hi', socialLinks: [{ platform: 'mail', url: 'mailto:a@b.c' }] }),
      section('about', 'About', 2, 1, { subheading: 'Dev', bio: 'Bio', skillGroups: [{ label: 'Tech', skills: ['JS'] }] }),
      section('experience', 'Experience', 3, 0, { items: [{ company: 'Co', role: 'Dev', duration: 'Apr 2025 – May 2025', bullets: ['x'] }] }),
      section('education', 'Education', 4, 0, { items: [{ institution: 'Uni', gpa: '7.8', duration: '2021 – 2025' }] }),
      section('projects', 'Projects', 5, 1, { items: [{ name: 'Same', description: 'd' }, { name: 'Same', description: 'e' }] }),
      section('custom', 'Projects', 6, 1, { heading: 'Hi', body: 'b' }),
      section('contact', 'Contact', 7, 1, { socialLinks: [{ platform: 'instagram', url: 'https://i' }] }),
    ],
    { socialLinks: [{ platform: 'github', url: 'https://g' }] }
  );

  assert.deepEqual(docs.pages.items.map((p) => [p.slug, p.visible]), [
    ['', true], ['about', true], ['experience', false], ['projects', true], ['projects-page', true], ['contact', true],
  ]);
  assert.deepEqual(docs.profile.links.map((l) => l.platform), ['github', 'mail', 'instagram']);
  assert.equal(docs.profile.email, 'a@b.c');
  assert.equal(docs.education.items[0].grade, '7.8');
  assert.equal(docs.experience.items[0].start, '2025-04');
  assert.deepEqual(docs.projects.items.map((p) => [p.slug, p.summary]), [['same', 'd'], ['same-2', 'e']]);
});

test('page addresses that would break the site are refused', () => {
  const home = { title: 'Home', slug: '' };
  for (const slug of ['../x', 'uploads', 'site-assets', 'A B', '.well-known']) {
    assert.throws(() => normalize('pages', { items: [home, { title: 'P', slug }] }), /page address/, slug);
  }
  assert.throws(() => normalize('pages', { items: [home, home] }), /Two pages/);
  assert.throws(() => normalize('pages', { items: [{ title: 'P', slug: 'p' }] }), /home page/);
  assert.throws(() => normalize('nope', {}), /Unknown content/);
  assert.deepEqual(normalize('skills', { groups: [{ label: 'L', skills: ['a', '', ' b '], extra: 1 }] }), {
    groups: [{ label: 'L', skills: ['a', 'b'] }],
  });
});

test('publishing only ever deletes files it wrote itself', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pub-'));
  const dir = (name) => path.join(root, name);
  const put = (rel, text = 'x') => {
    fs.mkdirSync(path.dirname(dir(rel)), { recursive: true });
    fs.writeFileSync(dir(rel), text);
  };
  put('client/index.html', 'template');
  put('client/site-assets/app-1.js');
  put('uploads/used.png');
  put('uploads/unused.png');
  put('site/.htaccess', 'host config');
  put('site/app.hammadansari/index.html', 'the CMS docroot');

  const options = { clientDir: dir('client'), uploadsDir: dir('uploads'), siteDir: dir('site'), manifestPath: dir('manifest.json') };
  await writeSite({ ...options, pages: { 'index.html': '<img src="/uploads/used.png">', 'old/index.html': 'old' } });
  assert.ok(fs.existsSync(dir('site/uploads/used.png')));
  assert.ok(!fs.existsSync(dir('site/uploads/unused.png')));
  assert.ok(fs.existsSync(dir('site/site-assets/app-1.js')));

  await writeSite({ ...options, pages: { 'index.html': 'new' } });
  assert.equal(fs.readFileSync(dir('site/index.html'), 'utf8'), 'new');
  assert.ok(!fs.existsSync(dir('site/old')), 'removed page and its folder are gone');
  assert.ok(!fs.existsSync(dir('site/uploads/used.png')));
  assert.equal(fs.readFileSync(dir('site/.htaccess'), 'utf8'), 'host config');
  assert.ok(fs.existsSync(dir('site/app.hammadansari/index.html')));

  await assert.rejects(writeSite({ ...options, pages: { '../escape.html': 'no' } }), /outside the site/);
  fs.rmSync(root, { recursive: true });
});
