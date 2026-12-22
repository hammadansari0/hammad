import './testEnv.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMessage } from '../src/mail/parse.js';
import { syncMailbox } from '../src/mail/sync.js';
import { destroy, moveTo, setFlag } from '../src/mail/actions.js';
import { build, outgoing, parseRecipients, MailError } from '../src/mail/compose.js';
import { cleanHtml } from '../src/mail/sanitize.js';
import { fakeImap, memoryStore } from './fakeMail.js';
import '../src/routes/mail.js'; // loads every mail dependency, as the app does

const raw = (id, subject, extra = {}) =>
  build({ from: 'A <a@x.com>', to: 'me@x.com', subject, text: 'hello there', date: new Date(), messageId: id, ...extra }).then((r) => r.raw);

test('parsing keeps subject, attachments and the thread', async () => {
  const source = await raw('<r@x>', 'Re: Hi', { inReplyTo: '<root@x>', references: ['<root@x>'], attachments: [{ filename: 'a.txt', content: 'abc' }] });
  const m = await parseMessage(source, { folder: 'INBOX', uid: 1, flags: new Set(['\\Seen']) });
  assert.equal(m.subject, 'Re: Hi');
  assert.equal(m.threadKey, '<root@x>');
  assert.equal(m.attachments[0].filename, 'a.txt');
  assert.ok(m.seen && !m.isWebsite);
});

test('sync imports once, follows flags and removals, and survives renumbering', async () => {
  const imap = fakeImap();
  const store = memoryStore();
  imap.put('INBOX', await raw('<1@x>', 'One'));
  imap.put('Sent', await raw('<2@x>', 'Two'), ['\\Seen']);
  assert.deepEqual(await syncMailbox(imap, store), []); // first import doesn't notify
  await syncMailbox(imap, store);
  assert.equal(store.rows.length, 2);

  imap.put('INBOX', await raw('<3@x>', 'Three'));
  imap.boxes.INBOX.messages[0].flags.add('\\Seen');
  assert.deepEqual((await syncMailbox(imap, store)).map((m) => m.subject), ['Three']);
  assert.ok(store.rows.find((r) => r.subject === 'One').seen);

  imap.boxes.INBOX.messages.shift();
  await syncMailbox(imap, store);
  assert.ok(!store.rows.some((r) => r.subject === 'One'));

  imap.boxes.INBOX.uidValidity = 2n;
  await syncMailbox(imap, store);
  assert.equal(store.rows.filter((r) => r.folder === 'INBOX').length, 1);
});

test('flags and moves reach the server; delete goes to Trash before destroying', async () => {
  const imap = fakeImap();
  const store = memoryStore();
  imap.put('INBOX', await raw('<1@x>', 'One'));
  await syncMailbox(imap, store);
  await setFlag(imap, store, [...store.rows], 'flagged', true);
  assert.ok(imap.boxes.INBOX.messages[0].flags.has('\\Flagged'));
  await destroy(imap, store, [...store.rows]);
  assert.equal(imap.boxes.INBOX.messages.length, 0);
  assert.equal(imap.boxes.Trash.messages.length, 1); // folder was created
  assert.equal(store.rows[0].folder, 'Trash');
  await moveTo(imap, store, [...store.rows], 'archive');
  await moveTo(imap, store, [...store.rows], 'trash');
  await destroy(imap, store, [...store.rows]);
  assert.equal(imap.boxes.Trash.messages.length, 0);
  assert.equal(store.rows.length, 0);
});

test('recipients are validated and replies are threaded', async () => {
  assert.deepEqual(parseRecipients('Jo <jo@x.com>; b@y.co'), [{ name: 'Jo', address: 'jo@x.com' }, { name: '', address: 'b@y.co' }]);
  assert.throws(() => parseRecipients('nope'), MailError);
  const m = outgoing({ from: 'me@x.com', to: 'a@x.com', subject: 's', body: 'b', signature: 'Me', parent: { messageId: '<p@x>', threadKey: '<root@x>' } });
  assert.equal(m.inReplyTo, '<p@x>');
  assert.deepEqual(m.references, ['<root@x>', '<p@x>']);
  assert.equal(m.text, 'b\n\n-- \nMe');
});

test('received HTML loses anything active', () => {
  const out = cleanHtml('<script>x()</script><img src="https://t.example/p.gif" onerror="x()"><a href="javascript:x()">a</a><iframe></iframe><form><input></form>');
  assert.ok(!/script|onerror|javascript:|iframe|form|input/.test(out), out);
});
