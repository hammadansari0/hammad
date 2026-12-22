// CLI entry point for cron: `node server/scripts/pollInbox.js`. Runs one
// mailbox sync and exits, so it works even if the cPanel Passenger app has
// gone idle and isn't running the in-process timer.
import { syncNow } from '../src/mail/imap.js';
import { pool } from '../src/db.js';

syncNow()
  .catch((err) => {
    console.error('Mail sync failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
