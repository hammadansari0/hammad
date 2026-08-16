import express from 'express';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import path from 'node:path';
import { config } from './config.js';
import { publicRouter } from './routes/public.js';
import { authRouter } from './routes/auth.js';
import { cmsRouter } from './routes/sections.js';
import { previewRouter } from './routes/preview.js';
import { requireAuth } from './middleware/auth.js';
import { pollInbox } from './email/inboundPoller.js';

const app = express();

app.set('trust proxy', 1);
app.use(cookieParser());
app.use(express.json());

app.use('/uploads', express.static(config.uploadsDir));

app.use('/api/cms/auth', authRouter);
app.use('/api/cms/preview', requireAuth, previewRouter);
app.use('/api/cms', requireAuth, cmsRouter);
app.use('/api', publicRouter);

// One Node process serves both the public domain and the CMS subdomain
// (the host's Node App Manager doesn't reliably run two isolated processes
// per domain on this account, so per-request Host-header routing is the
// robust option instead of relying on two separate deployments). APP_MODE
// forces a root regardless of hostname — useful for local dev.
function rootDistDirFor(req) {
  if (config.appMode === 'cms') return config.cmsDistDir;
  if (config.appMode === 'public') return config.publicDistDir;
  return req.hostname?.startsWith('app.') ? config.cmsDistDir : config.publicDistDir;
}

// SPA static + fallback for client-side routes (both the public site and
// the CMS are client-rendered single-page apps), chosen per request host.
app.use((req, res, next) => express.static(rootDistDirFor(req))(req, res, next));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }
  res.sendFile(path.join(rootDistDirFor(req), 'index.html'));
});

// Multer throws before route handlers run (e.g. file over the 10MB limit,
// more than 5 files), so without this it fell through to Express's default
// HTML error page and the CMS just showed a generic "Failed to send" —
// this turns those into JSON the frontend can actually surface to the user.
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'One of the attached files is over the 10MB limit.'
        : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE'
        ? 'You can attach up to 5 files.'
        : 'Failed to upload attachments.';
    return res.status(400).json({ error: message });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Something went wrong.' });
});

app.listen(config.port, () => {
  console.log(`Server listening on port ${config.port} (${config.nodeEnv}, APP_MODE=${config.appMode})`);
});

// Best-effort in-process fallback so inbound replies still get picked up
// without cron being set up — a cPanel Node app can go idle between
// requests, so this is a supplement to (not a replacement for) the
// `npm run poll-inbox` cron job, which is what guarantees timely delivery.
if (config.imap.configured) {
  pollInbox().catch((err) => console.error('[inboundPoller] initial poll failed:', err.message));
  setInterval(() => {
    pollInbox().catch((err) => console.error('[inboundPoller] poll failed:', err.message));
  }, config.imap.pollIntervalMs);
}
