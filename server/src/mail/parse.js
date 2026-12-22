import crypto from 'node:crypto';
import { simpleParser } from 'mailparser';

const addresses = (field) =>
  [field].flat().filter(Boolean).flatMap((f) => f.value ?? []).filter((a) => a.address).map((a) => ({ name: a.name || '', email: a.address.toLowerCase() }));

// Every message in a conversation shares the first Message-ID of the chain.
export function threadKey({ references, inReplyTo, messageId }, fallback) {
  const root = [references].flat().filter(Boolean)[0] || inReplyTo || messageId || fallback;
  return root.length <= 190 ? root : crypto.createHash('sha256').update(root).digest('hex');
}

export async function parseMessage(source, { folder, uid, flags = new Set() }) {
  const mail = await simpleParser(source);
  const from = addresses(mail.from)[0] ?? { name: '', email: '' };
  const text = (mail.text || '').trim();
  return {
    folder,
    uid,
    messageId: mail.messageId?.slice(0, 500) ?? null,
    inReplyTo: mail.inReplyTo?.slice(0, 500) ?? null,
    threadKey: threadKey(mail, `${folder}:${uid}`),
    fromName: from.name.slice(0, 255),
    fromEmail: from.email.slice(0, 255),
    to: addresses(mail.to),
    cc: addresses(mail.cc),
    bcc: addresses(mail.bcc),
    subject: (mail.subject || '').slice(0, 500),
    sentAt: mail.date ?? new Date(),
    snippet: text.replace(/\s+/g, ' ').slice(0, 200),
    text: text.slice(0, 500_000),
    html: (mail.html || '').slice(0, 2_000_000),
    // Only the description is kept; files are fetched from the server on demand.
    attachments: (mail.attachments ?? []).map((a, index) => ({ index, filename: a.filename || `attachment-${index + 1}`, size: a.size, mimeType: a.contentType })),
    seen: flags.has('\\Seen'),
    flagged: flags.has('\\Flagged'),
    isWebsite: mail.headers.has('x-website-contact'),
  };
}
