// Run once after the new mailbox goes live: files the old CMS-sent mail in the
// Sent folder, so it isn't left behind. Contact-form entries stay out of the
// mailbox; the CMS lists them under Contact Form.
// Safe to run again. Mail that arrived by email is already on the server.
import path from 'node:path';
import fs from 'node:fs';
import { pool } from '../src/db.js';
import { config } from '../src/config.js';
import { build } from '../src/mail/compose.js';
import { withMailbox, syncNow } from '../src/mail/imap.js';
import { ensureFolder } from '../src/mail/sync.js';

async function appendOnce(client, folder, options, flags, date) {
  const lock = await client.getMailboxLock(folder);
  try {
    const existing = await client.search({ header: { 'message-id': options.messageId } }, { uid: true });
    if (existing?.length) return 0;
  } finally {
    lock.release();
  }
  const { raw } = await build(options, { keepBcc: true });
  await client.append(folder, raw, flags, new Date(date));
  return 1;
}

try {
  const [sent] = await pool.query(
    "SELECT id, to_email AS toEmail, subject, body, attachments, email_message_id AS messageId, created_at AS date FROM message_replies WHERE direction = 'outbound' ORDER BY created_at"
  );
  await withMailbox(async (client) => {
    let count = 0;
    const folder = await ensureFolder(client, 'sent');
    for (const row of sent) {
      const files = (typeof row.attachments === 'string' ? JSON.parse(row.attachments) : row.attachments) ?? [];
      count += await appendOnce(client, folder, {
        from: { name: 'Hammad Ansari', address: config.smtp.user },
        to: row.toEmail,
        subject: row.subject,
        text: row.body,
        date: row.date,
        messageId: row.messageId || `<history-${row.id}@hammadansari.com.np>`,
        attachments: files
          .map((f) => ({ filename: f.filename, path: path.join(config.emailAttachmentsDir, f.storedName) }))
          .filter((f) => fs.existsSync(f.path)),
      }, ['\\Seen'], row.date);
    }
    console.log(`Added ${count} old messages to the mailbox.`);
  });
  await syncNow();
} catch (err) {
  console.error('Import failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
