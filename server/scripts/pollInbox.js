// CLI entry point for cron: `node server/scripts/pollInbox.js`. Runs one
// poll pass and exits, so it works even if the cPanel Passenger app has
// gone idle and isn't running the in-process interval poller.
import { pollInbox } from '../src/email/inboundPoller.js';
import { pool } from '../src/db.js';

pollInbox()
  .catch((err) => {
    console.error('pollInbox failed:', err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
