// Changes go to the mail server first; the local copy follows.
import { ensureFolder } from './sync.js';

function byFolder(messages) {
  const groups = new Map();
  for (const m of messages) groups.set(m.folder, [...(groups.get(m.folder) ?? []), m]);
  return groups;
}

async function inFolder(client, path, work) {
  const lock = await client.getMailboxLock(path);
  try {
    return await work();
  } finally {
    lock.release();
  }
}

const range = (messages) => messages.map((m) => m.uid).join(',');

export async function setFlag(client, store, messages, flag, on) {
  const name = { seen: '\\Seen', flagged: '\\Flagged' }[flag];
  for (const [path, group] of byFolder(messages)) {
    await inFolder(client, path, () => client[on ? 'messageFlagsAdd' : 'messageFlagsRemove'](range(group), [name], { uid: true }));
    for (const m of group) await store.setFlags(m.id, { seen: m.seen, flagged: m.flagged, [flag]: on });
  }
}

export async function moveTo(client, store, messages, role) {
  const target = await ensureFolder(client, role);
  for (const [path, group] of byFolder(messages)) {
    if (path === target) continue;
    const result = await inFolder(client, path, () => client.messageMove(range(group), target, { uid: true }));
    // A moved message gets a new UID. Without one, the next sync re-imports it.
    for (const m of group) {
      const uid = result?.uidMap?.get(m.uid);
      if (uid) await store.relocate(m.id, target, uid);
      else await store.remove(m.id);
    }
  }
}

// Delete means "move to Trash"; only mail already in Trash is destroyed.
export async function destroy(client, store, messages) {
  const trash = await ensureFolder(client, 'trash');
  const inTrash = messages.filter((m) => m.folder === trash);
  if (inTrash.length) {
    await inFolder(client, trash, () => client.messageDelete(range(inTrash), { uid: true }));
    for (const m of inTrash) await store.remove(m.id);
  }
  await moveTo(client, store, messages.filter((m) => m.folder !== trash), 'trash');
}

export async function fetchSource(client, message) {
  return inFolder(client, message.folder, async () => {
    const found = await client.fetchOne(String(message.uid), { uid: true, source: true }, { uid: true });
    return found?.source ?? null;
  });
}
