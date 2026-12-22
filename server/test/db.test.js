import fs from 'node:fs';
// The real queries against a real (in-memory) SQLite database.
import './testEnv.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

process.env.IMAP_HOST = 'imap.invalid';
const { pool, openDatabase } = await import('../src/db.js');
const { runMigrations, importContent } = await import('../migrations/run.js');
const { copyTables } = await import('../migrations/fromMysql.js');
const content = await import('../src/content/store.js');
const { store } = await import('../src/mail/store.js');
const { notesRouter } = await import('../src/routes/notes.js');
const { cvRouter } = await import('../src/routes/cv.js');
const { cmsRouter } = await import('../src/routes/sections.js');
const { publicRouter } = await import('../src/routes/public.js');
const { contactRouter } = await import('../src/routes/contact.js');

const { addLegalPages } = await import('../src/content/legal.js');
await runMigrations(pool);

// Rows shaped the way mysql2 returns them.
const old = {
  admin_users: [{ id: 3, username: 'hammad', password_hash: 'h', created_at: new Date('2026-01-02T03:04:05Z'), updated_at: new Date() }],
  sections: [{ id: 1, key: 'home', type: 'home', title: 'Home', sort_order: 1, is_visible: 1, is_removable: 0 }],
  section_content: [{ section_id: 1, content: { name: 'A Person' }, draft_content: null }],
  site_settings: [{ id: 1, content: '{"logoText":"A"}' }],
  contact_messages: [{ id: 5, name: 'V', email: 'v@x.com', message: 'hi', is_read: 0, ip_address: '1.1.1.1' }],
  imap_sync_state: [{ id: 1, last_uid: 9 }],
};
const source = {
  async query(sql) {
    if (sql === 'SHOW TABLES') return [Object.keys(old).map((t) => ({ t }))];
    return [old[sql.match(/`(\w+)`/)[1]]];
  },
};

test('the old data is copied once, then converted', async () => {
  const counts = await copyTables(pool, source);
  assert.equal(counts.admin_users, 1);
  assert.equal(counts.contact_messages, 1);
  assert.equal(await copyTables(pool, source), null); // never over existing data
  const [[user]] = await pool.query('SELECT id, created_at AS at FROM admin_users WHERE username = ?', ['HAMMAD']);
  assert.deepEqual([user.id, user.at], [3, '2026-01-02T03:04:05.000Z']);
  assert.equal(await importContent(pool), true);
  assert.equal(await importContent(pool), false);
});

test('legal pages are added once, and stay deleted', async () => {
  assert.equal(await addLegalPages(pool, 'https://example.test'), true);
  const { pages } = await content.loadContent();
  assert.deepEqual(pages.items.filter((p) => p.inFooter).map((p) => p.slug), ['privacy', 'terms']);
  // The migration ran before these pages existed here, so run it again over them.
  await pool.execute("UPDATE content_docs SET published = replace(published, '\"unlisted\":true', '\"unlisted\":false') WHERE doc_key = 'pages'");
  await pool.exec(fs.readFileSync(new URL('../migrations/003_unlisted_legal_pages.sql', import.meta.url), 'utf8'));
  const after = (await content.loadContent()).pages.items;
  assert.deepEqual(after.map((p) => p.slug), pages.items.map((p) => p.slug));
  assert.deepEqual(after.filter((p) => p.unlisted).map((p) => p.slug), ['privacy', 'terms']);
  await pool.execute("UPDATE content_docs SET published = ? WHERE doc_key = 'pages'", [JSON.stringify({ items: pages.items.filter((p) => !p.inFooter) })]);
  assert.equal(await addLegalPages(pool, 'https://example.test'), false);
});

test('a failed copy leaves nothing behind', async () => {
  const db = openDatabase(':memory:');
  await runMigrations(db);
  const bad = { query: async (sql) => (sql === 'SHOW TABLES' ? [[{ t: 'admin_users' }, { t: 'notes' }]] : [sql.includes('notes') ? [{ id: 1 }] : old.admin_users]) };
  await assert.rejects(copyTables(db, bad));
  const [[{ count }]] = await db.query('SELECT COUNT(*) AS count FROM admin_users');
  assert.equal(count, 0);
});

test('content drafts and publishing', async () => {
  await content.saveDraft('profile', { name: 'B Person' });
  assert.equal((await content.loadContent({ drafts: true })).profile.name, 'B Person');
  assert.equal((await content.loadContent()).profile.name, 'A Person');
  await content.markPublished();
  assert.equal((await content.loadContent()).profile.name, 'B Person');
});

test('mail storage queries', async () => {
  await store.saveFolder({ path: 'INBOX', role: 'inbox', uidValidity: '1', lastUid: 0 });
  await store.saveFolder({ path: 'INBOX', role: 'inbox', uidValidity: '1', lastUid: 2 });
  assert.equal((await store.folderState('INBOX')).lastUid, 2);
  const message = {
    folder: 'INBOX', uid: 1, messageId: '<a@x>', inReplyTo: null, threadKey: '<a@x>', fromName: 'V', fromEmail: 'v@x.com',
    to: [{ email: 'me@x.com' }], cc: [], bcc: [], subject: '100% done', sentAt: new Date('2026-05-01T10:00:00Z'),
    snippet: 's', text: 'body', html: '', attachments: [{ index: 0 }], seen: false, flagged: false, isWebsite: true,
  };
  await store.insert(message);
  await store.insert(message); // same folder and uid: ignored
  const list = await store.list({ role: 'inbox', query: '100%' });
  assert.equal(list.length, 1);
  assert.deepEqual([list[0].attachmentCount, list[0].isWebsite, list[0].seen, list[0].to[0].email], [1, true, false, 'me@x.com']);
  assert.equal((await store.list({ role: 'inbox', query: '100x' })).length, 0);
  assert.equal((await store.list({ role: 'inbox', before: '2026-04-01T00:00:00Z' })).length, 0);
  assert.equal((await store.folders()).inbox, 1);
  await store.setFlags(list[0].id, { seen: true, flagged: true });
  assert.equal((await store.byIds([list[0].id, 999]))[0].flagged, true);
  assert.equal((await store.thread(list[0])).length, 1);
  await store.saveSettings({ signature: 'a', templates: [] });
  await store.saveSettings({ signature: 'b', templates: [{ name: 'n', body: '' }] });
  assert.equal((await store.settings()).signature, 'b');
  await store.relocate(list[0].id, 'Trash', 4);
  assert.deepEqual((await store.listUids('Trash')).map((r) => r.uid), [4]);
  await store.clearFolder('Trash');
});

test('the mail sync lock admits one run at a time', async () => {
  const claim = () =>
    pool.execute(
      `INSERT INTO locks (name, expires_at) VALUES ('mail_sync', ?)
       ON CONFLICT(name) DO UPDATE SET expires_at = excluded.expires_at WHERE locks.expires_at < ?`,
      [new Date(Date.now() + 60_000), new Date()]
    );
  assert.equal((await claim())[0].affectedRows, 1);
  assert.equal((await claim())[0].affectedRows, 0);
});

test('contact-form entries and their replies', async (t) => {
  await pool.execute("INSERT INTO contact_messages (name, email, message) VALUES ('Mail only', 'm@x.com', 'not from the form')");
  await store.recordContactReply(5, { to: 'v@x.com', subject: 'Re', body: 'thanks', attachments: [], messageId: '<r@x>' });
  const server = express().use('/contact', contactRouter).listen(0);
  t.after(() => server.close());
  const get = async (url) => (await fetch(`http://127.0.0.1:${server.address().port}/contact${url}`)).json();
  const list = await get('/');
  assert.deepEqual(list.map((e) => [e.id, e.replies, e.isRead]), [[5, 1, false]]);
  assert.deepEqual((await get('/5')).replies.map((r) => [r.direction, r.body]), [['outbound', 'thanks']]);
  assert.equal((await get('/'))[0].isRead, true);
});

test('notes, CV, settings and legacy sections over HTTP', async (t) => {
  const app = express().use(express.json());
  app.use('/notes', notesRouter);
  app.use('/cv', cvRouter);
  app.use('/cms', cmsRouter);
  app.use('/api', publicRouter);
  const server = app.listen(0);
  t.after(() => server.close());
  const call = async (method, url, body) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
    assert.ok(res.ok, `${method} ${url} ${res.status}`);
    return res.json();
  };

  const note = await call('POST', '/notes', { title: 'n', tags: ['A'], remindOn: '2026-01-31' });
  assert.deepEqual([note.tags, note.remindOn, note.pinned], [['a'], '2026-01-31', false]);
  assert.equal((await call('PUT', `/notes/${note.id}`, { ...note, pinned: true, trashed: true })).pinned, true);
  await call('DELETE', `/notes/${note.id}`);
  assert.deepEqual(await call('GET', '/notes'), []);

  const version = await call('POST', '/cv', { name: 'One', isPublic: true });
  await call('PUT', `/cv/${version.id}`, { name: 'Two', isPublic: false });
  assert.deepEqual((await call('GET', '/cv')).versions.map((v) => [v.name, v.isPublic]), [['Two', false]]);

  await call('PATCH', '/cms/site-settings', { content: { logoText: 'Z' } });
  assert.equal((await call('GET', '/cms/site-settings')).logoText, 'Z');
  const sections = await call('GET', '/api/sections');
  assert.equal(sections.sections[0].content.name, 'A Person');
});
