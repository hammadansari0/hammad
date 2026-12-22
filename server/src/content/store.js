import { pool } from '../db.js';
import { DOC_KEYS, normalize } from './schema.js';

const parse = (value) => (typeof value === 'string' ? JSON.parse(value) : value);

async function readRows() {
  const [rows] = await pool.query('SELECT doc_key AS docKey, published, draft FROM content_docs');
  return new Map(rows.map((r) => [r.docKey, { published: parse(r.published), draft: parse(r.draft) }]));
}

export async function listDocs() {
  const rows = await readRows();
  return Object.fromEntries(
    DOC_KEYS.map((key) => {
      const row = rows.get(key);
      return [key, { data: row?.draft ?? row?.published ?? normalize(key, key === 'pages' ? { items: [{ title: 'Home', slug: '', visible: true }] } : {}), hasDraft: row?.draft != null }];
    })
  );
}

// Everything the renderer needs. `drafts` picks saved drafts over published.
export async function loadContent({ drafts = false } = {}) {
  const rows = await readRows();
  const content = {};
  for (const [key, row] of rows) content[key] = (drafts ? row.draft : null) ?? row.published ?? undefined;
  const [settings] = await pool.query('SELECT content FROM site_settings WHERE id = 1');
  content.settings = parse(settings[0]?.content) ?? {};
  return content;
}

export async function saveDraft(key, data) {
  const doc = normalize(key, data);
  await pool.execute(
    'INSERT INTO content_docs (doc_key, draft) VALUES (?, ?) ON CONFLICT(doc_key) DO UPDATE SET draft = excluded.draft',
    [key, JSON.stringify(doc)]
  );
  return doc;
}

export async function discardDraft(key) {
  await pool.execute('UPDATE content_docs SET draft = NULL WHERE doc_key = ?', [key]);
}

export async function markPublished() {
  await pool.query('UPDATE content_docs SET published = COALESCE(draft, published), draft = NULL');
}
