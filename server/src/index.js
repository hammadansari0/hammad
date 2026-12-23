import express from 'express';
import fs from 'node:fs';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import path from 'node:path';
import { config } from './config.js';
import { publicRouter } from './routes/public.js';
import { authRouter } from './routes/auth.js';
import { cmsRouter } from './routes/sections.js';
import { contentRouter, previewRouter } from './routes/content.js';
import { cvRouter } from './routes/cv.js';
import { seoRouter } from './routes/seo.js';
import { notesRouter } from './routes/notes.js';
import { contactRouter } from './routes/contact.js';
import { createGamesRouter } from './routes/games.js';
import { requireAuth } from './middleware/auth.js';
import { createMailRouter } from './routes/mail.js';
import { syncNow } from './mail/imap.js';

const app = express();

app.set('trust proxy', 1);
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));

app.use('/uploads', express.static(config.uploadsDir));

app.use('/api/cms/auth', authRouter);
app.use('/api/cms/preview', requireAuth, previewRouter);
app.use('/api/cms/cv', requireAuth, cvRouter);
app.use('/api/cms/notes', requireAuth, notesRouter);
app.use('/api/cms/seo', requireAuth, seoRouter);
app.use('/api/cms/contact', requireAuth, contactRouter);
app.use('/api/cms/mail', requireAuth, createMailRouter());
app.use('/api/cms', requireAuth, contentRouter, cmsRouter);
app.use('/api/games', createGamesRouter());
app.use('/api', publicRouter);

// One Node process serves both the public domain and the CMS subdomain
// (the host's Node App Manager doesn't reliably run two isolated processes
// per domain on this account, so per-request Host-header routing is the
// robust option instead of relying on two separate deployments). APP_MODE
// forces a root regardless of hostname — useful for local dev.
function isCmsRequest(req) {
  if (config.appMode === 'auto') return Boolean(req.hostname?.startsWith('app.'));
  return config.appMode === 'cms';
}

const cmsStatic = express.static(config.cmsDistDir);
// Built asset names change with their content, so browsers may keep them.
const siteStatic = express.static(config.siteDir, {
  setHeaders(res, file) {
    if (file.split(path.sep).includes('site-assets')) res.set('Cache-Control', 'public, max-age=31536000, immutable');
  },
});
const legacyStatic = express.static(config.publicDistDir);
// The website's own assets, needed by the preview inside the CMS.
const webAssets = express.static(path.join(config.webBuildDir, 'client'), { index: false });
const sitePublished = () => fs.existsSync(path.join(config.siteDir, 'index.html'));

app.use((req, res, next) => {
  if (isCmsRequest(req)) return cmsStatic(req, res, () => webAssets(req, res, next));
  // Before the first publish, the public domain keeps serving the old build.
  return (sitePublished() ? siteStatic : legacyStatic)(req, res, next);
});

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
  if (isCmsRequest(req)) return res.sendFile(path.join(config.cmsDistDir, 'index.html'));
  if (sitePublished()) return res.status(404).sendFile(path.join(config.siteDir, '404.html'));
  res.sendFile(path.join(config.publicDistDir, 'index.html'));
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

// Best-effort in-process sync. A cPanel Node app can go idle between requests,
// so the `npm run poll-inbox` cron job is what guarantees timely delivery.
if (config.imap.configured) {
  const sync = () => syncNow().catch((err) => console.error('[mail] sync failed:', err.message));
  sync();
  setInterval(sync, config.imap.pollIntervalMs);
}
