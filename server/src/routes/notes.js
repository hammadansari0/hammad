import { Router } from 'express';
import { pool } from '../db.js';

export const notesRouter = Router();

const COLUMNS = `id, title, body, tags, pinned, archived, trashed, remind_on AS remindOn,
  link_type AS linkType, link_ref AS linkRef, updated_at AS updatedAt`;

const shape = (r) => ({
  ...r,
  tags: typeof r.tags === 'string' ? JSON.parse(r.tags) : r.tags,
  pinned: Boolean(r.pinned),
  archived: Boolean(r.archived),
  trashed: Boolean(r.trashed),
});

export function cleanNote(input = {}) {
  const tags = Array.isArray(input.tags) ? input.tags : [];
  return {
    title: String(input.title ?? '').slice(0, 200),
    body: String(input.body ?? ''),
    tags: [...new Set(tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))].slice(0, 20),
    pinned: Boolean(input.pinned),
    archived: Boolean(input.archived),
    trashed: Boolean(input.trashed),
    remindOn: /^\d{4}-\d{2}-\d{2}$/.test(input.remindOn ?? '') ? input.remindOn : null,
    linkType: ['project', 'email'].includes(input.linkType) ? input.linkType : null,
    linkRef: input.linkRef ? String(input.linkRef).slice(0, 190) : null,
  };
}

const values = (n) => [n.title, n.body, JSON.stringify(n.tags), n.pinned, n.archived, n.trashed, n.remindOn, n.linkType, n.linkRef];

const wrap = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (err) {
    console.error(`${req.method} ${req.originalUrl} failed:`, err);
    res.status(500).json({ error: 'The notes request failed.' });
  }
};

async function find(id) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM notes WHERE id = ?`, [id]);
  return rows[0] ? shape(rows[0]) : null;
}

notesRouter.get('/', wrap(async (req, res) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM notes ORDER BY pinned DESC, updated_at DESC`);
  res.json(rows.map(shape));
}));

notesRouter.post('/', wrap(async (req, res) => {
  const [result] = await pool.execute(
    'INSERT INTO notes (title, body, tags, pinned, archived, trashed, remind_on, link_type, link_ref) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    values(cleanNote(req.body))
  );
  res.status(201).json(await find(result.insertId));
}));

notesRouter.put('/:id', wrap(async (req, res) => {
  await pool.execute(
    'UPDATE notes SET title = ?, body = ?, tags = ?, pinned = ?, archived = ?, trashed = ?, remind_on = ?, link_type = ?, link_ref = ?, updated_at = strftime(\'%Y-%m-%dT%H:%M:%fZ\', \'now\') WHERE id = ?',
    [...values(cleanNote(req.body)), req.params.id]
  );
  const note = await find(req.params.id);
  return note ? res.json(note) : res.status(404).json({ error: 'Note not found.' });
}));

// Only a note already in the trash can be deleted for good.
notesRouter.delete('/:id', wrap(async (req, res) => {
  await pool.execute('DELETE FROM notes WHERE id = ? AND trashed = 1', [req.params.id]);
  res.json({ success: true });
}));
