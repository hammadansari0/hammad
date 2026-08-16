import { Router } from 'express';
import path from 'node:path';
import { pool } from '../db.js';
import { upload } from '../middleware/upload.js';
import { emailUpload } from '../middleware/emailUpload.js';
import { getTransporter } from '../email/transporter.js';
import { renderComposeEmail } from '../email/templates/composeEmail.js';
import { renderReplyEmail } from '../email/templates/replyEmail.js';
import { config } from '../config.js';

export const cmsRouter = Router();

function mapReplyRow(r) {
  return { ...r, attachments: r.attachments ?? [] };
}

// req.files (from emailUpload, disk storage) -> both the nodemailer
// attachment list and the JSON meta persisted on message_replies. storedName
// is the on-disk filename (uuid-based) so the CMS can re-download the
// original file later; filename is the name shown to the user.
function buildAttachments(files) {
  const mailAttachments = (files ?? []).map((f) => ({
    filename: f.originalname,
    path: f.path,
    contentType: f.mimetype,
  }));
  const meta = (files ?? []).map((f) => ({
    filename: f.originalname,
    storedName: f.filename,
    size: f.size,
    mimeType: f.mimetype,
  }));
  return { mailAttachments, meta };
}

async function fetchSectionById(id) {
  const [rows] = await pool.query(
    `SELECT s.id, s.\`key\`, s.type, s.title, s.sort_order AS sortOrder,
            s.is_visible AS isVisible, s.is_removable AS isRemovable,
            sc.content, sc.draft_content AS draftContent
     FROM sections s
     JOIN section_content sc ON sc.section_id = s.id
     WHERE s.id = ?`,
    [id]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    ...row,
    isVisible: !!row.isVisible,
    isRemovable: !!row.isRemovable,
    hasDraft: row.draftContent !== null,
  };
}

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40) || 'section';
}

// ---- Sections ----

cmsRouter.get('/sections', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT s.id, s.\`key\`, s.type, s.title, s.sort_order AS sortOrder,
              s.is_visible AS isVisible, s.is_removable AS isRemovable,
              sc.content, sc.draft_content AS draftContent
       FROM sections s
       JOIN section_content sc ON sc.section_id = s.id
       ORDER BY s.sort_order ASC`
    );
    res.json(
      rows.map((r) => ({
        ...r,
        isVisible: !!r.isVisible,
        isRemovable: !!r.isRemovable,
        hasDraft: r.draftContent !== null,
      }))
    );
  } catch (err) {
    console.error('GET /api/cms/sections failed:', err);
    res.status(500).json({ error: 'Failed to load sections.' });
  }
});

cmsRouter.patch('/sections/reorder', async (req, res) => {
  const { order } = req.body ?? {};
  if (!Array.isArray(order) || order.length === 0) {
    return res.status(400).json({ error: '`order` must be a non-empty array of section ids.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (let i = 0; i < order.length; i++) {
      await connection.execute('UPDATE sections SET sort_order = ? WHERE id = ?', [i + 1, order[i]]);
    }
    await connection.commit();
    res.json({ success: true });
  } catch (err) {
    await connection.rollback();
    console.error('PATCH /api/cms/sections/reorder failed:', err);
    res.status(500).json({ error: 'Failed to reorder sections.' });
  } finally {
    connection.release();
  }
});

cmsRouter.patch('/sections/:id/visibility', async (req, res) => {
  const { isVisible } = req.body ?? {};
  try {
    await pool.execute('UPDATE sections SET is_visible = ? WHERE id = ?', [
      isVisible ? 1 : 0,
      req.params.id,
    ]);
    res.json(await fetchSectionById(req.params.id));
  } catch (err) {
    console.error('PATCH /api/cms/sections/:id/visibility failed:', err);
    res.status(500).json({ error: 'Failed to update visibility.' });
  }
});

// Saves as a DRAFT — does not change what the public site serves until
// /publish is called. This is what powers the CMS's preview-before-publish
// workflow.
cmsRouter.patch('/sections/:id/content', async (req, res) => {
  const { content } = req.body ?? {};
  if (!content || typeof content !== 'object') {
    return res.status(400).json({ error: '`content` must be an object.' });
  }
  try {
    await pool.execute(
      'UPDATE section_content SET draft_content = ? WHERE section_id = ?',
      [JSON.stringify(content), req.params.id]
    );
    res.json(await fetchSectionById(req.params.id));
  } catch (err) {
    console.error('PATCH /api/cms/sections/:id/content failed:', err);
    res.status(500).json({ error: 'Failed to update section content.' });
  }
});

// Promotes the current draft to live content. No-op (but still succeeds)
// if there is no pending draft.
cmsRouter.post('/sections/:id/publish', async (req, res) => {
  try {
    await pool.execute(
      `UPDATE section_content
       SET content = COALESCE(draft_content, content), draft_content = NULL
       WHERE section_id = ?`,
      [req.params.id]
    );
    res.json(await fetchSectionById(req.params.id));
  } catch (err) {
    console.error('POST /api/cms/sections/:id/publish failed:', err);
    res.status(500).json({ error: 'Failed to publish section.' });
  }
});

// Throws away the pending draft, reverting to the currently-live content.
cmsRouter.post('/sections/:id/discard-draft', async (req, res) => {
  try {
    await pool.execute(
      'UPDATE section_content SET draft_content = NULL WHERE section_id = ?',
      [req.params.id]
    );
    res.json(await fetchSectionById(req.params.id));
  } catch (err) {
    console.error('POST /api/cms/sections/:id/discard-draft failed:', err);
    res.status(500).json({ error: 'Failed to discard draft.' });
  }
});

cmsRouter.post('/sections', async (req, res) => {
  const { title } = req.body ?? {};
  if (!title?.trim()) {
    return res.status(400).json({ error: 'Title is required.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [[{ maxOrder }]] = await connection.query(
      'SELECT COALESCE(MAX(sort_order), 0) AS maxOrder FROM sections'
    );
    const key = `custom-${slugify(title)}-${Date.now().toString(36)}`;
    const content = { heading: title.trim(), body: '', image: null };

    const [result] = await connection.execute(
      'INSERT INTO sections (`key`, type, title, sort_order, is_visible, is_removable) VALUES (?, ?, ?, ?, 1, 1)',
      [key, 'custom', title.trim(), maxOrder + 1]
    );
    await connection.execute(
      'INSERT INTO section_content (section_id, content) VALUES (?, ?)',
      [result.insertId, JSON.stringify(content)]
    );

    await connection.commit();
    res.status(201).json({
      id: result.insertId,
      key,
      type: 'custom',
      title: title.trim(),
      sortOrder: maxOrder + 1,
      isVisible: true,
      isRemovable: true,
      content,
    });
  } catch (err) {
    await connection.rollback();
    console.error('POST /api/cms/sections failed:', err);
    res.status(500).json({ error: 'Failed to create section.' });
  } finally {
    connection.release();
  }
});

cmsRouter.delete('/sections/:id', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const [[section]] = await connection.query('SELECT * FROM sections WHERE id = ?', [req.params.id]);
    if (!section) {
      connection.release();
      return res.status(404).json({ error: 'Section not found.' });
    }
    if (!section.is_removable) {
      connection.release();
      return res.status(403).json({ error: 'This section cannot be deleted.' });
    }

    await connection.beginTransaction();
    await connection.execute('DELETE FROM sections WHERE id = ?', [req.params.id]);

    const [remaining] = await connection.query('SELECT id FROM sections ORDER BY sort_order ASC');
    for (let i = 0; i < remaining.length; i++) {
      await connection.execute('UPDATE sections SET sort_order = ? WHERE id = ?', [i + 1, remaining[i].id]);
    }

    await connection.commit();
    res.json({ success: true });
  } catch (err) {
    await connection.rollback();
    console.error('DELETE /api/cms/sections/:id failed:', err);
    res.status(500).json({ error: 'Failed to delete section.' });
  } finally {
    connection.release();
  }
});

// ---- Media ----

cmsRouter.post('/media/upload', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded.' });
  }

  try {
    const urlPath = `/uploads/${req.file.filename}`;
    await pool.execute(
      'INSERT INTO media (filename, original_name, mime_type, size_bytes, url_path) VALUES (?, ?, ?, ?, ?)',
      [req.file.filename, req.file.originalname, req.file.mimetype, req.file.size, urlPath]
    );
    res.status(201).json({ url: urlPath });
  } catch (err) {
    console.error('POST /api/cms/media/upload failed:', err);
    res.status(500).json({ error: 'Failed to save uploaded file.' });
  }
});

// ---- Messages ----

cmsRouter.get('/messages', async (req, res) => {
  const unreadOnly = req.query.unreadOnly === 'true';
  try {
    const [rows] = await pool.query(
      `SELECT m.id, m.name, m.email, m.message, m.is_read AS isRead, m.created_at AS createdAt,
              EXISTS(
                SELECT 1 FROM message_replies r
                WHERE r.message_id = m.id AND r.direction = 'inbound' AND r.is_read = 0
              ) AS hasUnreadReply
       FROM contact_messages m
       ${unreadOnly ? 'WHERE m.is_read = 0' : ''}
       ORDER BY m.created_at DESC`
    );
    res.json(rows.map((r) => ({ ...r, isRead: !!r.isRead, hasUnreadReply: !!r.hasUnreadReply })));
  } catch (err) {
    console.error('GET /api/cms/messages failed:', err);
    res.status(500).json({ error: 'Failed to load messages.' });
  }
});

cmsRouter.patch('/messages/:id/read', async (req, res) => {
  try {
    await pool.execute('UPDATE contact_messages SET is_read = 1 WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error('PATCH /api/cms/messages/:id/read failed:', err);
    res.status(500).json({ error: 'Failed to update message.' });
  }
});

cmsRouter.get('/messages/:id', async (req, res) => {
  try {
    const [[msg]] = await pool.query(
      `SELECT id, name, email, message, is_read AS isRead, created_at AS createdAt
       FROM contact_messages WHERE id = ?`,
      [req.params.id]
    );
    if (!msg) return res.status(404).json({ error: 'Message not found.' });

    const [replies] = await pool.query(
      `SELECT id, direction, to_email AS toEmail, from_email AS fromEmail, subject, body, attachments,
              is_read AS isRead, created_at AS createdAt
       FROM message_replies WHERE message_id = ? ORDER BY created_at ASC`,
      [req.params.id]
    );
    await pool.execute(
      `UPDATE message_replies SET is_read = 1 WHERE message_id = ? AND direction = 'inbound' AND is_read = 0`,
      [req.params.id]
    );
    res.json({
      ...msg,
      isRead: !!msg.isRead,
      replies: replies.map((r) => ({ ...mapReplyRow(r), isRead: !!r.isRead })),
    });
  } catch (err) {
    console.error('GET /api/cms/messages/:id failed:', err);
    res.status(500).json({ error: 'Failed to load message.' });
  }
});

cmsRouter.post('/messages/:id/reply', emailUpload.array('attachments', 5), async (req, res) => {
  const { subject, body } = req.body ?? {};
  if (!subject?.trim() || !body?.trim()) {
    return res.status(400).json({ error: 'Subject and body are required.' });
  }

  const transporter = getTransporter();
  if (!transporter) return res.status(503).json({ error: 'Email sending is not configured.' });

  try {
    const [[msg]] = await pool.query('SELECT name, email FROM contact_messages WHERE id = ?', [req.params.id]);
    if (!msg) return res.status(404).json({ error: 'Message not found.' });

    const { mailAttachments, meta } = buildAttachments(req.files);

    const info = await transporter.sendMail({
      from: `"Hammad Ansari" <${config.smtp.user}>`,
      to: msg.email,
      subject: subject.trim(),
      html: renderReplyEmail({ contactName: msg.name, bodyText: body.trim() }).html,
      attachments: mailAttachments,
    });

    const [result] = await pool.execute(
      `INSERT INTO message_replies (message_id, direction, to_email, subject, body, attachments, email_message_id, is_read)
       VALUES (?, 'outbound', ?, ?, ?, ?, ?, 1)`,
      [req.params.id, msg.email, subject.trim(), body.trim(), JSON.stringify(meta), info.messageId ?? null]
    );
    await pool.execute('UPDATE contact_messages SET is_read = 1 WHERE id = ?', [req.params.id]);

    res.status(201).json({
      id: result.insertId,
      direction: 'outbound',
      toEmail: msg.email,
      subject: subject.trim(),
      body: body.trim(),
      attachments: meta,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('POST /api/cms/messages/:id/reply failed:', err);
    res.status(500).json({ error: 'Failed to send reply.' });
  }
});

// ---- Standalone compose (not tied to an inbound message) ----

cmsRouter.get('/emails/sent', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.id, r.to_email AS toEmail, r.subject, r.body, r.attachments, r.created_at AS createdAt,
              EXISTS(
                SELECT 1 FROM message_replies x
                WHERE x.root_reply_id = r.id AND x.direction = 'inbound' AND x.is_read = 0
              ) AS hasUnreadReply
       FROM message_replies r
       WHERE r.message_id IS NULL AND r.root_reply_id IS NULL
       ORDER BY r.created_at DESC`
    );
    res.json(rows.map((r) => ({ ...mapReplyRow(r), hasUnreadReply: !!r.hasUnreadReply })));
  } catch (err) {
    console.error('GET /api/cms/emails/sent failed:', err);
    res.status(500).json({ error: 'Failed to load sent emails.' });
  }
});

// Standalone (not tied to a contact-form message) sent email plus any
// inbound replies the recipient has sent back, threaded via root_reply_id.
cmsRouter.get('/emails/sent/:id', async (req, res) => {
  try {
    const [[root]] = await pool.query(
      `SELECT id, to_email AS toEmail, subject, body, attachments, created_at AS createdAt
       FROM message_replies WHERE id = ? AND message_id IS NULL AND root_reply_id IS NULL`,
      [req.params.id]
    );
    if (!root) return res.status(404).json({ error: 'Sent email not found.' });

    const [replies] = await pool.query(
      `SELECT id, direction, to_email AS toEmail, from_email AS fromEmail, subject, body, attachments,
              is_read AS isRead, created_at AS createdAt
       FROM message_replies WHERE root_reply_id = ? ORDER BY created_at ASC`,
      [req.params.id]
    );
    await pool.execute(
      `UPDATE message_replies SET is_read = 1 WHERE root_reply_id = ? AND direction = 'inbound' AND is_read = 0`,
      [req.params.id]
    );

    res.json({
      ...mapReplyRow(root),
      replies: replies.map((r) => ({ ...mapReplyRow(r), isRead: !!r.isRead })),
    });
  } catch (err) {
    console.error('GET /api/cms/emails/sent/:id failed:', err);
    res.status(500).json({ error: 'Failed to load sent email.' });
  }
});

// Continue a standalone thread — replying from the Sent tab after the
// recipient has written back.
cmsRouter.post('/emails/sent/:id/reply', emailUpload.array('attachments', 5), async (req, res) => {
  const { subject, body } = req.body ?? {};
  if (!subject?.trim() || !body?.trim()) {
    return res.status(400).json({ error: 'Subject and body are required.' });
  }

  const transporter = getTransporter();
  if (!transporter) return res.status(503).json({ error: 'Email sending is not configured.' });

  try {
    const [[root]] = await pool.query(
      `SELECT to_email AS toEmail FROM message_replies WHERE id = ? AND message_id IS NULL AND root_reply_id IS NULL`,
      [req.params.id]
    );
    if (!root) return res.status(404).json({ error: 'Sent email not found.' });

    const { mailAttachments, meta } = buildAttachments(req.files);

    const info = await transporter.sendMail({
      from: `"Hammad Ansari" <${config.smtp.user}>`,
      to: root.toEmail,
      subject: subject.trim(),
      html: renderReplyEmail({ contactName: root.toEmail, bodyText: body.trim() }).html,
      attachments: mailAttachments,
    });

    const [result] = await pool.execute(
      `INSERT INTO message_replies (message_id, direction, root_reply_id, to_email, subject, body, attachments, email_message_id, is_read)
       VALUES (NULL, 'outbound', ?, ?, ?, ?, ?, ?, 1)`,
      [req.params.id, root.toEmail, subject.trim(), body.trim(), JSON.stringify(meta), info.messageId ?? null]
    );

    res.status(201).json({
      id: result.insertId,
      direction: 'outbound',
      toEmail: root.toEmail,
      subject: subject.trim(),
      body: body.trim(),
      attachments: meta,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('POST /api/cms/emails/sent/:id/reply failed:', err);
    res.status(500).json({ error: 'Failed to send reply.' });
  }
});

cmsRouter.post('/emails/send', emailUpload.array('attachments', 5), async (req, res) => {
  const { to, subject, body } = req.body ?? {};
  if (!to?.trim() || !subject?.trim() || !body?.trim()) {
    return res.status(400).json({ error: 'To, subject, and body are required.' });
  }

  const transporter = getTransporter();
  if (!transporter) return res.status(503).json({ error: 'Email sending is not configured.' });

  try {
    const { mailAttachments, meta } = buildAttachments(req.files);

    const info = await transporter.sendMail({
      from: `"Hammad Ansari" <${config.smtp.user}>`,
      to: to.trim(),
      subject: subject.trim(),
      html: renderComposeEmail({ bodyText: body.trim() }).html,
      attachments: mailAttachments,
    });

    const [result] = await pool.execute(
      `INSERT INTO message_replies (message_id, direction, to_email, subject, body, attachments, email_message_id, is_read)
       VALUES (NULL, 'outbound', ?, ?, ?, ?, ?, 1)`,
      [to.trim(), subject.trim(), body.trim(), JSON.stringify(meta), info.messageId ?? null]
    );

    res.status(201).json({
      id: result.insertId,
      direction: 'outbound',
      toEmail: to.trim(),
      subject: subject.trim(),
      body: body.trim(),
      attachments: meta,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('POST /api/cms/emails/send failed:', err);
    res.status(500).json({ error: 'Failed to send email.' });
  }
});

// storedName is only ever accepted if it's found inside that reply's own
// attachments column — never used to build a path directly from the URL —
// so this can't be used to read arbitrary files off disk.
cmsRouter.get('/attachments/:replyId/:storedName', async (req, res) => {
  try {
    const [[reply]] = await pool.query('SELECT attachments FROM message_replies WHERE id = ?', [req.params.replyId]);
    if (!reply) return res.status(404).json({ error: 'Attachment not found.' });

    const match = (reply.attachments ?? []).find((a) => a.storedName === req.params.storedName);
    if (!match) return res.status(404).json({ error: 'Attachment not found.' });

    res.download(path.join(config.emailAttachmentsDir, match.storedName), match.filename);
  } catch (err) {
    console.error('GET /api/cms/attachments/:replyId/:storedName failed:', err);
    res.status(500).json({ error: 'Failed to download attachment.' });
  }
});

// ---- Site settings ----

cmsRouter.get('/site-settings', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT content FROM site_settings WHERE id = 1');
    res.json(rows[0]?.content ?? null);
  } catch (err) {
    console.error('GET /api/cms/site-settings failed:', err);
    res.status(500).json({ error: 'Failed to load site settings.' });
  }
});

cmsRouter.patch('/site-settings', async (req, res) => {
  const { content } = req.body ?? {};
  if (!content || typeof content !== 'object') {
    return res.status(400).json({ error: '`content` must be an object.' });
  }
  try {
    await pool.execute(
      'INSERT INTO site_settings (id, content) VALUES (1, ?) ON DUPLICATE KEY UPDATE content = ?',
      [JSON.stringify(content), JSON.stringify(content)]
    );
    res.json(content);
  } catch (err) {
    console.error('PATCH /api/cms/site-settings failed:', err);
    res.status(500).json({ error: 'Failed to update site settings.' });
  }
});
