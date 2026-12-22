import './testEnv.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

const { pool } = await import('../src/db.js');
const { runMigrations } = await import('../migrations/run.js');
const { addBlog, LIKES_NOTE, POSTS } = await import('../src/content/blog.js');
const { normalize } = await import('../src/content/schema.js');
const { loadContent } = await import('../src/content/store.js');
const { publicRouter } = await import('../src/routes/public.js');

await runMigrations(pool);
const pages = normalize('pages', { items: [
  { title: 'Home', slug: '' },
  { title: 'Contact', slug: 'contact' },
  { title: 'Privacy', slug: 'privacy', blocks: [{ type: 'text', body: 'You can block or delete cookies in your browser.' }] },
] });
await pool.execute("INSERT INTO content_docs (doc_key, published) VALUES ('pages', ?)", [JSON.stringify(pages)]);

test('the blog is added once, before Contact, and the privacy page says what likes keep', async () => {
  assert.equal(await addBlog(pool), true);
  assert.equal(await addBlog(pool), false);
  const content = await loadContent();
  assert.deepEqual(content.pages.items.map((p) => p.slug), ['', 'blog', 'contact', 'privacy']);
  assert.equal(content.blog.items.length, POSTS.length);
  assert.ok(content.pages.items[3].blocks[0].body.includes(LIKES_NOTE));
});

test('one like per visitor, only on real posts', async () => {
  const server = express().use(express.json()).use('/api', publicRouter).listen(0);
  const url = `http://127.0.0.1:${server.address().port}/api/likes`;
  const set = (slug, liked) => fetch(`${url}/${slug}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ liked }) });
  const slug = POSTS[0].slug;
  try {
    assert.deepEqual(await (await set(slug, true)).json(), { count: 1, liked: true });
    assert.deepEqual(await (await set(slug, true)).json(), { count: 1, liked: true });
    assert.deepEqual(await (await fetch(url)).json(), { counts: { [slug]: 1 }, liked: [slug] });
    assert.equal((await set('no-such-post', true)).status, 404);
    assert.deepEqual(await (await set(slug, false)).json(), { count: 0, liked: false });
    const [rows] = await pool.query('SELECT visitor FROM post_likes');
    assert.equal(rows.length, 0);
  } finally {
    server.close();
  }
});
