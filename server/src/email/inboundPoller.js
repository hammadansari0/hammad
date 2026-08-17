import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import EmailReplyParser from 'email-reply-parser';
import { pool } from '../db.js';
import { config } from '../config.js';

let polling = false;

async function getSyncState() {
  const [[row]] = await pool.query('SELECT uid_validity AS uidValidity, last_uid AS lastUid FROM imap_sync_state WHERE id = 1');
  return row ?? { uidValidity: null, lastUid: null };
}

async function saveSyncState(uidValidity, lastUid) {
  await pool.execute(
    `INSERT INTO imap_sync_state (id, uid_validity, last_uid) VALUES (1, ?, ?)
     ON DUPLICATE KEY UPDATE uid_validity = VALUES(uid_validity), last_uid = VALUES(last_uid)`,
    [uidValidity, lastUid]
  );
}

function extractEmail(addressText = '') {
  const match = String(addressText).match(/<([^>]+)>/);
  return (match ? match[1] : addressText).trim().toLowerCase();
}

// Given the headers of an inbound email, find which existing sent
// message/reply it's answering, by walking In-Reply-To then References
// against message_replies.email_message_id (the Message-ID we stamped when
// we sent it).
async function findThreadParent(inReplyTo, references) {
  const candidates = [inReplyTo, ...references].filter(Boolean);
  for (const msgId of candidates) {
    const [[row]] = await pool.query(
      'SELECT id, message_id AS messageId, root_reply_id AS rootReplyId FROM message_replies WHERE email_message_id = ? LIMIT 1',
      [msgId]
    );
    if (row) return row;
  }
  return null;
}

// Fallback when the reply has no matching In-Reply-To/References (some mail
// clients strip them): thread by sender address against the most recent
// contact-form conversation from that address.
async function findThreadByFromAddress(fromEmail) {
  const [[row]] = await pool.query(
    'SELECT id FROM contact_messages WHERE email = ? ORDER BY created_at DESC LIMIT 1',
    [fromEmail]
  );
  return row ? { messageId: row.id, rootReplyId: null } : null;
}

// Inbound mail is full of quoted history ("On ... wrote:", ">" quote
// blocks, "Sent from my iPhone" signatures) that the CMS shouldn't show —
// only the part the person actually typed. Falls back to the raw body if
// the parser strips everything (e.g. a reply that's ONLY quoted text).
// Gmail/Outlook hard-wrap a long "On <date>, <name> <email> wrote:" quote
// header across two lines once it exceeds their line-length limit — that
// splits it right where email-reply-parser's single-line boundary regex
// needs it whole, so the parser fails to find the boundary and returns the
// entire quoted history as "visible" text. Rejoin those two lines first.
function unwrapQuoteHeader(text) {
  return text.replace(/^(On\b[^\n]{0,300})\n([^\n]{0,200}\bwrote:\s*)$/gm, '$1 $2');
}

function extractReplyText(parsed) {
  const raw = (parsed.text || '').trim() || (parsed.html ? String(parsed.html).replace(/<[^>]+>/g, ' ').trim() : '');
  if (!raw) return '';
  try {
    const visible = new EmailReplyParser().read(unwrapQuoteHeader(raw)).getVisibleText().trim();
    return visible || raw;
  } catch {
    return raw;
  }
}

async function persistAttachments(attachments) {
  await fs.mkdir(config.emailAttachmentsDir, { recursive: true });
  const meta = [];
  for (const att of attachments ?? []) {
    if (!att.content) continue;
    const ext = path.extname(att.filename || '') || '';
    const storedName = `${crypto.randomUUID()}${ext}`;
    await fs.writeFile(path.join(config.emailAttachmentsDir, storedName), att.content);
    meta.push({
      filename: att.filename || storedName,
      storedName,
      size: att.size ?? att.content.length,
      mimeType: att.contentType,
    });
  }
  return meta;
}

async function processMessage(parsed) {
  const fromEmail = extractEmail(parsed.from?.value?.[0]?.address || parsed.from?.text || '');
  if (!fromEmail || fromEmail === config.smtp.user?.toLowerCase()) return; // ignore our own sent copies

  const inReplyTo = parsed.inReplyTo || null;
  const references = Array.isArray(parsed.references) ? parsed.references : parsed.references ? [parsed.references] : [];
  const bodyText = extractReplyText(parsed).slice(0, 20000);

  const parent = (await findThreadParent(inReplyTo, references)) ?? (await findThreadByFromAddress(fromEmail));

  if (!parent) {
    // No existing conversation with this sender — a fresh email straight
    // to the inbox, not a reply to anything the CMS sent. Surface it the
    // same way a contact-form submission would, so it's visible and
    // repliable from the Messages tab.
    const fromName = parsed.from?.value?.[0]?.name?.trim() || fromEmail;
    await pool.execute(
      'INSERT INTO contact_messages (name, email, message, ip_address) VALUES (?, ?, ?, NULL)',
      [fromName.slice(0, 150), fromEmail, bodyText || '(no message body)']
    );
    return;
  }

  const messageId = parent.messageId ?? null;
  const rootReplyId = messageId ? null : parent.rootReplyId ?? parent.id;

  const attachmentsMeta = await persistAttachments(parsed.attachments);

  await pool.execute(
    `INSERT INTO message_replies
       (message_id, direction, root_reply_id, to_email, from_email, subject, body, attachments, email_message_id, in_reply_to, is_read)
     VALUES (?, 'inbound', ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [
      messageId,
      rootReplyId,
      config.smtp.user,
      fromEmail,
      parsed.subject || '(no subject)',
      bodyText,
      JSON.stringify(attachmentsMeta),
      parsed.messageId || null,
      inReplyTo,
    ]
  );
}

export async function pollInbox() {
  if (!config.imap.configured || polling) return;
  polling = true;

  const client = new ImapFlow({
    host: config.imap.host,
    port: config.imap.port,
    secure: config.imap.secure,
    auth: { user: config.imap.user, pass: config.imap.password },
    logger: false,
  });

  try {
    await client.connect();
    const lock = await client.getMailboxLock(config.imap.mailbox);
    try {
      const mailbox = client.mailbox;
      const state = await getSyncState();

      // Mailbox was recreated (UIDVALIDITY changed) — start over from
      // "now" rather than reprocessing (or missing) the whole history.
      const sameMailboxInstance = state.uidValidity && String(state.uidValidity) === String(mailbox.uidValidity);
      const startUid = sameMailboxInstance && state.lastUid ? Number(state.lastUid) + 1 : Number(mailbox.uidNext);
      let maxUidSeen = sameMailboxInstance && state.lastUid ? Number(state.lastUid) : Number(mailbox.uidNext) - 1;

      if (startUid <= Number(mailbox.uidNext) - 1) {
        for await (const message of client.fetch(`${startUid}:*`, { uid: true, source: true }, { uid: true })) {
          if (message.uid < startUid) continue;
          maxUidSeen = Math.max(maxUidSeen, message.uid);
          try {
            const parsed = await simpleParser(message.source);
            await processMessage(parsed);
          } catch (err) {
            console.error('[inboundPoller] failed to process message uid', message.uid, err);
          }
        }
      }

      await saveSyncState(mailbox.uidValidity, maxUidSeen);
    } finally {
      lock.release();
    }
  } catch (err) {
    console.error('[inboundPoller] poll failed:', err.message);
  } finally {
    await client.logout().catch(() => {});
    polling = false;
  }
}
