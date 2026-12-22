// Copies the mailbox into the store. `client` is an ImapFlow connection and
// `store` the database (or stand-ins with the same methods).
import { parseMessage } from './parse.js';

const BY_NAME = { sent: /^(sent|sent items|sent messages)$/i, drafts: /^drafts?$/i, junk: /^(spam|junk)$/i, trash: /^(trash|deleted items)$/i, archive: /^archives?$/i };
const BY_FLAG = { '\\Sent': 'sent', '\\Drafts': 'drafts', '\\Junk': 'junk', '\\Trash': 'trash', '\\Archive': 'archive' };
export const ROLES = ['inbox', 'sent', 'drafts', 'junk', 'trash', 'archive'];

export async function findFolders(client) {
  const found = {};
  const boxes = await client.list();
  for (const box of boxes) {
    const role = box.path.toUpperCase() === 'INBOX' ? 'inbox' : BY_FLAG[box.specialUse];
    if (role && !found[role]) found[role] = box.path;
  }
  for (const box of boxes) {
    const role = Object.keys(BY_NAME).find((r) => !found[r] && BY_NAME[r].test(box.name));
    if (role) found[role] = box.path;
  }
  return found;
}

// The folder for a role, creating it if the mail account doesn't have one.
export async function ensureFolder(client, role) {
  const folders = await findFolders(client);
  if (folders[role]) return folders[role];
  const name = { sent: 'Sent', drafts: 'Drafts', junk: 'Junk', trash: 'Trash', archive: 'Archive' }[role];
  const created = await client.mailboxCreate(`${client.namespace?.prefix ?? ''}${name}`);
  return created.path;
}

async function syncFolder(client, store, path, role, limit) {
  const lock = await client.getMailboxLock(path);
  const added = [];
  try {
    const uidValidity = String(client.mailbox.uidValidity);
    let state = await store.folderState(path);
    if (state && state.uidValidity !== uidValidity) {
      // The server renumbered the folder: the cached UIDs mean nothing now.
      await store.clearFolder(path);
      state = null;
    }
    let lastUid = state?.lastUid ?? 0;
    const firstImport = lastUid === 0;

    if (client.mailbox.exists === 0) {
      await store.clearFolder(path);
      await store.saveFolder({ path, role, uidValidity, lastUid });
      return { added, firstImport };
    }

    // What the server has now: used to find new, changed and removed mail.
    const remote = new Map();
    for await (const m of client.fetch('1:*', { uid: true, flags: true }, { uid: true })) remote.set(Number(m.uid), m.flags ?? new Set());

    for (const local of await store.listUids(path)) {
      const flags = remote.get(local.uid);
      if (!flags) await store.remove(local.id);
      else if (flags.has('\\Seen') !== local.seen || flags.has('\\Flagged') !== local.flagged) {
        await store.setFlags(local.id, { seen: flags.has('\\Seen'), flagged: flags.has('\\Flagged') });
      }
    }

    // Oldest first, a batch per run, so a large first import can't time out.
    const fresh = [...remote.keys()].filter((uid) => uid > lastUid).sort((a, b) => a - b).slice(0, limit);
    for (const uid of fresh) {
      const message = await client.fetchOne(String(uid), { uid: true, source: true }, { uid: true });
      if (message?.source) {
        try {
          const parsed = await parseMessage(message.source, { folder: path, uid, flags: remote.get(uid) });
          await store.insert(parsed);
          added.push(parsed);
        } catch (err) {
          console.error(`[mail] could not import ${path} uid ${uid}:`, err.message);
        }
      }
      lastUid = uid;
      await store.saveFolder({ path, role, uidValidity, lastUid });
    }
    await store.saveFolder({ path, role, uidValidity, lastUid });
    return { added, firstImport };
  } finally {
    lock.release();
  }
}

// Returns newly arrived unread inbox mail, for notifications.
export async function syncMailbox(client, store, { limit = 200 } = {}) {
  const arrived = [];
  for (const [role, path] of Object.entries(await findFolders(client))) {
    const { added, firstImport } = await syncFolder(client, store, path, role, limit);
    if (role === 'inbox' && !firstImport) arrived.push(...added.filter((m) => !m.seen && Date.now() - m.sentAt < 86_400_000));
  }
  return arrived;
}
