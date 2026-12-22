import MailComposer from 'nodemailer/lib/mail-composer/index.js';
import { renderComposeEmail } from '../email/templates/composeEmail.js';

const EMAIL = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;

export class MailError extends Error {}

// "Name <a@b.c>, d@e.f" -> validated list.
export function parseRecipients(value) {
  return String(value ?? '')
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = part.match(/^(.*?)\s*<([^<>]+)>$/);
      const address = (match ? match[2] : part).trim();
      if (!EMAIL.test(address)) throw new MailError(`"${part}" is not an email address.`);
      return { name: match ? match[1].replace(/^"|"$/g, '') : '', address };
    });
}

export function build(options, { keepBcc = false } = {}) {
  const node = new MailComposer(options).compile();
  node.keepBcc = keepBcc;
  return new Promise((resolve, reject) => node.build((err, raw) => (err ? reject(err) : resolve({ raw, envelope: node.getEnvelope(), messageId: node.messageId() }))));
}

export function outgoing({ from, to, cc, bcc, subject, body, signature, parent, attachments }) {
  const text = [body, signature].filter(Boolean).join('\n\n-- \n');
  const references = parent?.messageId ? [...new Set([parent.threadKey.startsWith('<') ? parent.threadKey : null, parent.messageId].filter(Boolean))] : undefined;
  return {
    from,
    to,
    cc,
    bcc,
    subject,
    text,
    html: renderComposeEmail({ bodyText: text }).html,
    inReplyTo: parent?.messageId ?? undefined,
    references,
    attachments,
  };
}
