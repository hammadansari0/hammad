// Website contact-form submissions. They live in the database only, never in
// the mailbox; replies go out as ordinary email through routes/mail.js.
import { Router } from 'express';
import { pool } from '../db.js';

export const contactRouter = Router();

const wrap = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (err) {
    console.error(`${req.method} ${req.originalUrl} failed:`, err);
    res.status(500).json({ error: 'The request failed.' });
  }
};

// Rows without an IP address were emails filed here by the old mail poller.
const FORM = 'ip_address IS NOT NULL';

contactRouter.get('/', wrap(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.id, c.name, c.email, c.message, c.is_read AS isRead, c.created_at AS createdAt,
            (SELECT COUNT(*) FROM message_replies r WHERE r.message_id = c.id AND r.direction = 'outbound') AS replies
     FROM contact_messages c WHERE ${FORM} ORDER BY c.created_at DESC`
  );
  res.json(rows.map((r) => ({ ...r, isRead: Boolean(r.isRead) })));
}));

contactRouter.get('/:id', wrap(async (req, res) => {
  const [[entry]] = await pool.query(
    `SELECT id, name, email, message, created_at AS createdAt FROM contact_messages WHERE id = ? AND ${FORM}`,
    [req.params.id]
  );
  if (!entry) return res.status(404).json({ error: 'Not found.' });

  const [stored] = await pool.query(
    `SELECT direction, subject, body, email_message_id AS messageId, created_at AS date
     FROM message_replies WHERE message_id = ?`,
    [entry.id]
  );
  // Their answers arrive as normal email; show the ones since this submission.
  const [mail] = await pool.query(
    `SELECT 'inbound' AS direction, subject, body_text AS body, message_id AS messageId, sent_at AS date
     FROM mail_messages WHERE from_email = ? AND sent_at > ?`,
    [entry.email.toLowerCase(), entry.createdAt]
  );
  const known = new Set(stored.map((r) => r.messageId).filter(Boolean));
  const replies = [...stored, ...mail.filter((m) => !known.has(m.messageId))].sort((a, b) => a.date.localeCompare(b.date));

  await pool.execute('UPDATE contact_messages SET is_read = 1 WHERE id = ?', [entry.id]);
  res.json({ ...entry, replies });
}));

contactRouter.delete('/:id', wrap(async (req, res) => {
  await pool.execute('DELETE FROM contact_messages WHERE id = ?', [req.params.id]);
  res.json({ success: true });
}));
