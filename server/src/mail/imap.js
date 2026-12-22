import { ImapFlow } from 'imapflow';
import { pool } from '../db.js';
import { config } from '../config.js';
import { syncMailbox } from './sync.js';
import { store } from './store.js';
import { notify } from './push.js';

export async function withMailbox(work) {
  const { host, port, secure, user, password } = config.imap;
  const client = new ImapFlow({ host, port, secure, auth: { user, pass: password }, logger: false });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.logout().catch(() => {});
  }
}

// Cron and the web app can both ask at once, so the lock lives in the database.
// It expires, in case a run is killed before it can let go.
export async function syncNow() {
  if (!config.imap.configured) return false;
  const now = new Date();
  const [{ affectedRows }] = await pool.execute(
    `INSERT INTO locks (name, expires_at) VALUES ('mail_sync', ?)
     ON CONFLICT(name) DO UPDATE SET expires_at = excluded.expires_at WHERE locks.expires_at < ?`,
    [new Date(now.getTime() + 10 * 60_000), now]
  );
  if (!affectedRows) return false;
  try {
    await notify(await withMailbox((client) => syncMailbox(client, store)));
    return true;
  } finally {
    await pool.execute("DELETE FROM locks WHERE name = 'mail_sync'");
  }
}
