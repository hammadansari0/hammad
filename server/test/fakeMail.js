// In-memory stand-ins for the IMAP server and the mail tables.
export function fakeImap() {
  const boxes = {};
  const create = (path) => (boxes[path] ??= { path, uidValidity: 1n, nextUid: 1, messages: [] });
  create('INBOX');
  create('Sent');
  let current;
  const pick = (range) => current.messages.filter((m) => String(range).split(',').includes(String(m.uid)));
  const client = {
    boxes,
    put(path, source, flags = []) {
      const box = create(path);
      box.messages.push({ uid: box.nextUid, source, flags: new Set(flags) });
      return box.nextUid++;
    },
    list: async () => Object.keys(boxes).map((path) => ({ path, name: path, specialUse: path === 'Sent' ? '\\Sent' : undefined })),
    mailboxCreate: async (path) => create(path),
    async getMailboxLock(path) {
      current = boxes[path];
      client.mailbox = { uidValidity: current.uidValidity, exists: current.messages.length };
      return { release() {} };
    },
    async *fetch() {
      for (const m of current.messages) yield { uid: m.uid, flags: new Set(m.flags) };
    },
    fetchOne: async (uid) => pick(uid)[0],
    append: async (path, source, flags) => client.put(path, source, flags),
    messageFlagsAdd: async (range, flags) => pick(range).forEach((m) => flags.forEach((f) => m.flags.add(f))),
    messageFlagsRemove: async (range, flags) => pick(range).forEach((m) => flags.forEach((f) => m.flags.delete(f))),
    async messageMove(range, target) {
      const uidMap = new Map();
      for (const m of pick(range)) {
        uidMap.set(m.uid, client.put(target, m.source, [...m.flags]));
        current.messages.splice(current.messages.indexOf(m), 1);
      }
      return { uidMap };
    },
    messageDelete: async (range) => pick(range).forEach((m) => current.messages.splice(current.messages.indexOf(m), 1)),
  };
  return client;
}

export function memoryStore() {
  const rows = [];
  const folders = new Map();
  const roles = () => Object.fromEntries([...folders.values()].map((f) => [f.path, f.role]));
  let nextId = 1;
  let settings = { signature: '', templates: [] };
  const drop = (test) => {
    for (let i = rows.length - 1; i >= 0; i--) if (test(rows[i])) rows.splice(i, 1);
  };
  const find = (id) => rows.find((r) => r.id === id);
  return {
    rows,
    folderState: async (path) => (folders.has(path) ? { ...folders.get(path) } : null),
    saveFolder: async (f) => folders.set(f.path, { ...f }),
    clearFolder: async (path) => (drop((r) => r.folder === path), folders.delete(path)),
    listUids: async (path) => rows.filter((r) => r.folder === path).map(({ id, uid, seen, flagged }) => ({ id, uid, seen, flagged })),
    insert: async (m) => rows.push({ id: nextId++, ...m }),
    remove: async (id) => drop((r) => r.id === id),
    setFlags: async (id, flags) => Object.assign(find(id), flags),
    relocate: async (id, folder, uid) => {
      Object.assign(find(id), { folder, uid });
      if (!folders.has(folder)) folders.set(folder, { path: folder, role: folder.toLowerCase(), uidValidity: '1', lastUid: 0 });
    },
    folders: async () => Object.fromEntries([...folders.values()].map((f) => [f.role, rows.filter((r) => r.folder === f.path && !r.seen).length])),
    list: async ({ role, query, starred }) =>
      rows
        .filter((r) => roles()[r.folder] === role && (!starred || r.flagged) && (!query || `${r.subject} ${r.text} ${r.fromEmail}`.toLowerCase().includes(query.toLowerCase())))
        .sort((a, b) => b.sentAt - a.sentAt)
        .map((r) => ({ ...r })),
    byIds: async (ids) => rows.filter((r) => ids.includes(r.id)).map((r) => ({ ...r })),
    thread: async (m) => rows.filter((r) => r.threadKey === m.threadKey).sort((a, b) => a.sentAt - b.sentAt).map((r) => ({ ...r })),
    settings: async () => settings,
    saveSettings: async (s) => void (settings = s),
  };
}
