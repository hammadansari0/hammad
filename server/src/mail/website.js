// A contact-form submission is filed straight into the mailbox's Inbox, so it
// shows up in the CMS and in webmail like any other email.
import { config } from '../config.js';
import { build } from './compose.js';
import { withMailbox, syncNow } from './imap.js';

export const websiteMessage = ({ id, name, email, message, date = new Date() }) => ({
  from: { name, address: email },
  to: config.smtp.user || config.imap.user,
  subject: `Website message from ${name}`,
  text: message,
  date,
  messageId: `<website-contact-${id}@hammadansari.com.np>`,
  headers: { 'X-Website-Contact': String(id) },
});

export async function deliverWebsiteMessage(details) {
  if (!config.imap.configured) return;
  const { raw } = await build(websiteMessage(details));
  await withMailbox((client) => client.append('INBOX', raw, [], details.date ?? new Date()));
  await syncNow();
}
