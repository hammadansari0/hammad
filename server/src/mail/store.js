import { pool } from '../db.js';

const parse = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
const SUMMARY = `id, folder, uid, thread_key AS threadKey, message_id AS messageId, from_name AS fromName, from_email AS fromEmail,
  to_list AS \`to\`, subject, sent_at AS sentAt, snippet, seen, flagged, is_website AS isWebsite, json_array_length(attachments) AS attachmentCount`;
const FULL = `${SUMMARY}, cc_list AS cc, bcc_list AS bcc, body_text AS text, body_html AS html, attachments`;

function shape(row) {
  const out = { ...row, uid: Number(row.uid), seen: Boolean(row.seen), flagged: Boolean(row.flagged), isWebsite: Boolean(row.isWebsite) };
  for (const key of ['to', 'cc', 'bcc', 'attachments']) if (key in row) out[key] = parse(row[key]);
  return out;
}

export const store = {
  async folderState(path) {
    const [rows] = await pool.query('SELECT uid_validity AS uidValidity, last_uid AS lastUid FROM mail_folders WHERE path = ?', [path]);
    return rows[0] ? { uidValidity: rows[0].uidValidity, lastUid: Number(rows[0].lastUid) } : null;
  },
  async saveFolder({ path, role, uidValidity, lastUid }) {
    await pool.execute(
      `INSERT INTO mail_folders (path, role, uid_validity, last_uid) VALUES (?, ?, ?, ?)
       ON CONFLICT(path) DO UPDATE SET role = excluded.role, uid_validity = excluded.uid_validity, last_uid = excluded.last_uid`,
      [path, role, uidValidity, lastUid]
    );
  },
  async clearFolder(path) {
    await pool.execute('DELETE FROM mail_messages WHERE folder = ?', [path]);
    await pool.execute('DELETE FROM mail_folders WHERE path = ?', [path]);
  },
  async listUids(path) {
    const [rows] = await pool.query('SELECT id, uid, seen, flagged FROM mail_messages WHERE folder = ?', [path]);
    return rows.map((r) => ({ id: r.id, uid: Number(r.uid), seen: Boolean(r.seen), flagged: Boolean(r.flagged) }));
  },
  async insert(m) {
    await pool.execute(
      `INSERT OR IGNORE INTO mail_messages (folder, uid, message_id, in_reply_to, thread_key, from_name, from_email, to_list, cc_list, bcc_list,
         subject, sent_at, snippet, body_text, body_html, attachments, seen, flagged, is_website)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [m.folder, m.uid, m.messageId, m.inReplyTo, m.threadKey, m.fromName, m.fromEmail, JSON.stringify(m.to), JSON.stringify(m.cc), JSON.stringify(m.bcc),
        m.subject, m.sentAt, m.snippet, m.text, m.html, JSON.stringify(m.attachments), m.seen, m.flagged, m.isWebsite]
    );
  },
  async remove(id) {
    await pool.execute('DELETE FROM mail_messages WHERE id = ?', [id]);
  },
  async setFlags(id, { seen, flagged }) {
    await pool.execute('UPDATE mail_messages SET seen = ?, flagged = ? WHERE id = ?', [seen, flagged, id]);
  },
  async relocate(id, folder, uid) {
    await pool.execute('DELETE FROM mail_messages WHERE folder = ? AND uid = ?', [folder, uid]);
    await pool.execute('UPDATE mail_messages SET folder = ?, uid = ? WHERE id = ?', [folder, uid, id]);
  },

  // ---- reading, for the CMS ----
  async folders() {
    const [rows] = await pool.query(
      `SELECT f.role, COUNT(m.id) AS unread FROM mail_folders f
       LEFT JOIN mail_messages m ON m.folder = f.path AND m.seen = 0 GROUP BY f.role`
    );
    return Object.fromEntries(rows.map((r) => [r.role, Number(r.unread)]));
  },
  // One row per conversation, newest first.
  async list({ role, query, starred, before }) {
    const where = ['f.role = ?'];
    const params = [role];
    if (query) {
      const like = `%${query.replace(/[\\%_]/g, '\\$&')}%`;
      const columns = ['subject', 'from_email', 'from_name', 'to_list', 'body_text'];
      where.push(`(${columns.map((c) => `${c} LIKE ? ESCAPE '\\'`).join(' OR ')})`);
      params.push(like, like, like, like, like);
    }
    if (starred) where.push('flagged = 1');
    if (before) {
      where.push('sent_at < ?');
      params.push(new Date(before));
    }
    const [rows] = await pool.query(
      `SELECT ${SUMMARY} FROM mail_messages JOIN mail_folders f ON f.path = mail_messages.folder
       WHERE ${where.join(' AND ')} ORDER BY sent_at DESC LIMIT 100`,
      params
    );
    return rows.map(shape);
  },
  async byIds(ids) {
    if (!ids.length) return [];
    const [rows] = await pool.query(`SELECT ${FULL} FROM mail_messages WHERE id IN (?)`, [ids]);
    return rows.map(shape);
  },
  // The whole conversation; spam, trash and drafts only if that's what was opened.
  async thread(message) {
    const [rows] = await pool.query(
      `SELECT ${FULL} FROM mail_messages JOIN mail_folders f ON f.path = mail_messages.folder
       WHERE thread_key = ? AND (mail_messages.folder = ? OR f.role IN ('inbox', 'sent', 'archive')) ORDER BY sent_at`,
      [message.threadKey, message.folder]
    );
    return rows.map(shape);
  },

  // A reply to a contact-form entry is remembered with that entry.
  async recordContactReply(contactId, { to, subject, body, attachments, messageId }) {
    await pool.execute(
      `INSERT INTO message_replies (message_id, direction, to_email, subject, body, attachments, email_message_id)
       VALUES (?, 'outbound', ?, ?, ?, ?, ?)`,
      [contactId, to, subject, body, JSON.stringify(attachments), messageId]
    );
  },

  async settings() {
    const [rows] = await pool.query('SELECT signature, templates, history_imported AS historyImported FROM mail_settings WHERE id = 1');
    const row = rows[0];
    return { signature: row?.signature ?? '', templates: row ? parse(row.templates) : [], historyImported: Boolean(row?.historyImported) };
  },
  async saveSettings({ signature, templates }) {
    await pool.execute(
      `INSERT INTO mail_settings (id, signature, templates) VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET signature = excluded.signature, templates = excluded.templates`,
      [signature, JSON.stringify(templates)]
    );
  },
};
