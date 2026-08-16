import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { config } from './config.js';
import { publicRouter } from './routes/public.js';
import { authRouter } from './routes/auth.js';
import { cmsRouter } from './routes/sections.js';
import { previewRouter } from './routes/preview.js';
import { requireAuth } from './middleware/auth.js';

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

app.listen(config.port, () => {
  console.log(`Server listening on port ${config.port} (${config.nodeEnv}, APP_MODE=${config.appMode})`);
});
