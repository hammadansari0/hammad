import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { simpleParser } from 'mailparser';
import { config } from '../config.js';
import { emailUpload } from '../middleware/emailUpload.js';
import { store as dbStore } from '../mail/store.js';
import * as imap from '../mail/imap.js';
import * as push from '../mail/push.js';
import { getTransporter } from '../email/transporter.js';
import { ensureFolder, ROLES } from '../mail/sync.js';
import { destroy, fetchSource, moveTo, setFlag } from '../mail/actions.js';
import { MailError, build, outgoing, parseRecipients } from '../mail/compose.js';
import { cleanHtml } from '../mail/sanitize.js';

const FLAGS = { read: ['seen', true], unread: ['seen', false], star: ['flagged', true], unstar: ['flagged', false] };
const MOVES = { archive: 'archive', junk: 'junk', inbox: 'inbox', trash: 'trash' };

// Newest message stands for its conversation; `ids` are the ones it covers.
export function groupThreads(rows) {
  const threads = new Map();
  for (const row of rows) {
    const thread = threads.get(row.threadKey);
    if (!thread) threads.set(row.threadKey, { ...row, ids: [row.id] });
    else {
      thread.ids.push(row.id);
      thread.seen &&= row.seen;
      thread.flagged ||= row.flagged;
      thread.isWebsite ||= row.isWebsite;
    }
  }
  return [...threads.values()];
}

export function createMailRouter({
  store = dbStore,
  withMailbox = imap.withMailbox,
  syncNow = imap.syncNow,
  transport = getTransporter,
} = {}) {
  const router = Router();

  const wrap = (handler) => async (req, res) => {
    try {
      await handler(req, res);
    } catch (err) {
      if (err instanceof MailError) return res.status(400).json({ error: err.message });
      console.error(`${req.method} ${req.originalUrl} failed:`, err);
      res.status(502).json({ error: 'Could not reach the mailbox. Try again.' });
    } finally {
      // Uploads are only needed until the message is built.
      await Promise.all((req.files ?? []).map((f) => fs.unlink(f.path).catch(() => {})));
    }
  };

  const one = async (id) => {
    const [message] = await store.byIds([Number(id)]);
    return message;
  };

  router.get('/folders', wrap(async (req, res) => {
    res.json({
      configured: config.imap.configured,
      address: config.smtp.user ?? '',
      unread: await store.folders(),
      pushKey: push.pushEnabled ? config.vapid.publicKey : null,
    });
  }));

  router.post('/sync', wrap(async (req, res) => {
    res.json({ ran: await syncNow() });
  }));

  router.get('/messages', wrap(async (req, res) => {
    const role = ROLES.includes(req.query.folder) ? req.query.folder : 'inbox';
    const rows = await store.list({ role, query: String(req.query.q ?? '').trim(), starred: req.query.starred === '1', before: req.query.before });
    res.json({ threads: groupThreads(rows), more: rows.length === 100 ? rows.at(-1).sentAt : null });
  }));

  router.get('/messages/:id', wrap(async (req, res) => {
    const message = await one(req.params.id);
    if (!message) return res.status(404).json({ error: 'Message not found.' });
    const thread = await store.thread(message);
    const unread = thread.filter((m) => !m.seen);
    if (unread.length) {
      // Reading still works if the mail server can't be reached right now.
      await withMailbox((client) => setFlag(client, store, unread, 'seen', true)).catch((err) => console.error('[mail] mark read failed:', err.message));
    }
    res.json(thread.map((m) => ({ ...m, html: m.html ? cleanHtml(m.html) : '' })));
  }));

  router.post('/actions', wrap(async (req, res) => {
    const { ids, action } = req.body ?? {};
    const known = FLAGS[action] || MOVES[action] || action === 'delete';
    if (!Array.isArray(ids) || !ids.length || !known) throw new MailError('Choose messages and an action.');
    const messages = await store.byIds(ids.map(Number));
    await withMailbox(async (client) => {
      if (FLAGS[action]) await setFlag(client, store, messages, ...FLAGS[action]);
      else if (action === 'delete') await destroy(client, store, messages);
      else await moveTo(client, store, messages, MOVES[action]);
    });
    res.json({ success: true });
  }));

  router.get('/messages/:id/attachments/:index', wrap(async (req, res) => {
    const message = await one(req.params.id);
    const source = message && (await withMailbox((client) => fetchSource(client, message)));
    const file = source && (await simpleParser(source)).attachments[Number(req.params.index)];
    if (!file) return res.status(404).json({ error: 'Attachment not found.' });
    // Always a download, never rendered on the CMS's own address.
    res.set('X-Content-Type-Options', 'nosniff').attachment(file.filename || 'attachment').type('application/octet-stream').send(file.content);
  }));

  // What a send and a draft save have in common.
  async function prepare(req, { draft }) {
    const input = req.body ?? {};
    const parent = input.parentId ? await one(input.parentId) : null;
    const attachments = (req.files ?? []).map((f) => ({ filename: f.originalname, path: f.path, contentType: f.mimetype }));

    // Files carried over from a forwarded message or a saved draft.
    const carried = input.carryFrom ? await one(input.carryFrom) : null;
    if (carried?.attachments.length) {
      const source = await withMailbox((client) => fetchSource(client, carried));
      if (!source) throw new MailError('The original attachments are no longer on the server.');
      for (const file of (await simpleParser(source)).attachments) {
        attachments.push({ filename: file.filename, content: file.content, contentType: file.contentType });
      }
    }

    const { signature } = await store.settings();
    const from = { name: 'Hammad Ansari', address: config.smtp.user };
    return outgoing({
      from,
      to: parseRecipients(input.to),
      cc: parseRecipients(input.cc),
      bcc: parseRecipients(input.bcc),
      subject: String(input.subject ?? '').trim(),
      body: String(input.body ?? ''),
      signature: draft ? '' : signature,
      parent,
      attachments,
    });
  }

  async function dropDraft(client, draftId) {
    const old = draftId ? await one(draftId) : null;
    if (!old) return;
    const lock = await client.getMailboxLock(old.folder);
    try {
      await client.messageDelete(String(old.uid), { uid: true });
    } finally {
      lock.release();
    }
    await store.remove(old.id);
  }

  router.post('/send', emailUpload.array('attachments', 5), wrap(async (req, res) => {
    const transporter = transport();
    if (!transporter) return res.status(503).json({ error: 'Email sending is not configured.' });
    const options = await prepare(req, { draft: false });
    if (!options.to.length && !options.cc.length && !options.bcc.length) throw new MailError('Add at least one recipient.');
    if (!options.subject) throw new MailError('Add a subject.');
    options.messageId = `<${crypto.randomUUID()}@${config.smtp.user?.split('@')[1] ?? 'localhost'}>`;
    options.date = new Date();

    await transporter.sendMail(options);

    // The message has gone; a failure from here on must not read as "not sent".
    let warning = null;
    try {
      if (req.body.contactId) {
        await store.recordContactReply(Number(req.body.contactId), {
          to: options.to.map((r) => r.address).join(', '),
          subject: options.subject,
          body: String(req.body.body ?? ''),
          attachments: options.attachments.map((a) => ({ filename: a.filename })),
          messageId: options.messageId,
        });
      }
      const { raw } = await build(options, { keepBcc: true });
      await withMailbox(async (client) => {
        await client.append(await ensureFolder(client, 'sent'), raw, ['\\Seen'], options.date);
        await dropDraft(client, req.body.draftId);
      });
      await syncNow();
    } catch (err) {
      console.error('[mail] sent, but filing the copy failed:', err.message);
      warning = 'Sent, but a copy could not be saved to the Sent folder.';
    }
    res.status(201).json({ success: true, warning });
  }));

  router.post('/drafts', emailUpload.array('attachments', 5), wrap(async (req, res) => {
    const options = await prepare(req, { draft: true });
    options.messageId = `<draft-${crypto.randomUUID()}@localhost>`;
    const { raw } = await build(options, { keepBcc: true });
    await withMailbox(async (client) => {
      await client.append(await ensureFolder(client, 'drafts'), raw, ['\\Draft', '\\Seen']);
      await dropDraft(client, req.body.draftId);
    });
    await syncNow();
    res.status(201).json({ success: true });
  }));

  router.get('/settings', wrap(async (req, res) => {
    const { signature, templates } = await store.settings();
    res.json({ signature, templates });
  }));

  router.put('/settings', wrap(async (req, res) => {
    const templates = (Array.isArray(req.body?.templates) ? req.body.templates : [])
      .map((t) => ({ name: String(t.name ?? '').trim().slice(0, 80), body: String(t.body ?? '') }))
      .filter((t) => t.name);
    const saved = { signature: String(req.body?.signature ?? '').slice(0, 2000), templates };
    await store.saveSettings(saved);
    res.json(saved);
  }));

  router.post('/push/subscribe', wrap(async (req, res) => {
    const sub = req.body?.subscription;
    if (!sub?.endpoint?.startsWith('https://') || !sub.keys) throw new MailError('Invalid notification subscription.');
    await push.subscribe(sub);
    res.status(201).json({ success: true });
  }));

  return router;
}
