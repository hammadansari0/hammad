import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..');

// Load server/.env explicitly — don't rely on process.cwd(), which Passenger
// sets to the cPanel app root (public_html), not this server/ directory.
dotenv.config({ path: path.join(serverRoot, '.env') });

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const smtpConfigured = Boolean(
  process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD
);

if (!smtpConfigured) {
  console.warn('[config] SMTP is not fully configured — contact form emails will be skipped.');
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',

  // 'auto' (default) picks dist/ vs cms-dist/ per-request based on the Host
  // header (any hostname starting with "app." gets the CMS) — this single
  // process serves both hammadansari.com.np and app.hammadansari.com.np.
  // Force 'public' or 'cms' to always serve one bundle regardless of host
  // (e.g. for local dev of just one side).
  appMode: process.env.APP_MODE === 'cms' || process.env.APP_MODE === 'public' ? process.env.APP_MODE : 'auto',

  // Set to the shared parent domain (e.g. ".hammadansari.com.np") so the
  // login cookie set at app.hammadansari.com.np is also valid on
  // hammadansari.com.np — required for the CMS preview iframe (served from
  // the public domain) to authenticate. Leave blank for local dev.
  cookieDomain: process.env.COOKIE_DOMAIN || null,

  dbPath: process.env.DB_PATH === ':memory:' ? ':memory:' : path.resolve(serverRoot, process.env.DB_PATH || './data/cms.sqlite'),

  // The old database. Only read once, to copy its contents into SQLite; remove
  // these settings after the MySQL database has been deleted.
  mysql: process.env.DB_NAME
    ? {
        ...(process.env.DB_SOCKET_PATH
          ? { socketPath: process.env.DB_SOCKET_PATH }
          : { host: process.env.DB_HOST, port: Number(process.env.DB_PORT) || 3306 }),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD ?? '',
        database: process.env.DB_NAME,
      }
    : null,

  jwtSecret: required('JWT_SECRET'),

  // Where "forgot password" links are sent, and the CMS address they point
  // to. The URL comes from config rather than the request's Host header,
  // which the caller controls and could point at their own site.
  recoveryEmail: process.env.RECOVERY_EMAIL || process.env.ADMIN_NOTIFY_EMAIL,
  cmsUrl: (
    process.env.CMS_URL ||
    (process.env.NODE_ENV === 'production' ? 'https://app.hammadansari.com.np' : 'http://localhost:5173')
  ).replace(/\/+$/, ''),

  smtp: {
    configured: smtpConfigured,
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    secure: process.env.SMTP_SECURE !== 'false',
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASSWORD,
    adminNotifyEmail: process.env.ADMIN_NOTIFY_EMAIL,
  },

  // Polls the same mailbox used to send (SMTP_USER) for replies, so a
  // recipient hitting "reply" in their own inbox shows up in the CMS. Same
  // host/credentials as SMTP unless overridden — cPanel mailboxes expose
  // both on one server. Leave IMAP_HOST unset to disable polling entirely.
  imap: {
    configured: Boolean((process.env.IMAP_HOST || process.env.SMTP_HOST) && (process.env.IMAP_USER || process.env.SMTP_USER) && (process.env.IMAP_PASSWORD || process.env.SMTP_PASSWORD)),
    host: process.env.IMAP_HOST || process.env.SMTP_HOST,
    port: Number(process.env.IMAP_PORT) || 993,
    secure: process.env.IMAP_SECURE !== 'false',
    user: process.env.IMAP_USER || process.env.SMTP_USER,
    password: process.env.IMAP_PASSWORD || process.env.SMTP_PASSWORD,
    pollIntervalMs: Number(process.env.IMAP_POLL_INTERVAL_MS) || 3 * 60 * 1000,
  },

  // Web push keys for new-mail notifications (`npx web-push generate-vapid-keys`).
  vapid: { publicKey: process.env.VAPID_PUBLIC_KEY || '', privateKey: process.env.VAPID_PRIVATE_KEY || '' },

  publicDistDir: path.resolve(serverRoot, process.env.PUBLIC_DIST_DIR || '../dist'),
  cmsDistDir: path.resolve(serverRoot, process.env.CMS_DIST_DIR || '../cms-dist'),
  uploadsDir: path.resolve(serverRoot, process.env.UPLOADS_DIR || './uploads'),

  // The public site. `web-build/` is what the web deploy ships; publishing
  // renders it into siteDir. Until WEB_ROOT is set, siteDir is served by this
  // process; after the cut-over, point WEB_ROOT at the web server's folder.
  webBuildDir: path.resolve(serverRoot, process.env.WEB_BUILD_DIR || '../web-build'),
  siteDir: path.resolve(serverRoot, process.env.WEB_ROOT || '../site'),
  manifestPath: path.resolve(serverRoot, process.env.PUBLISH_MANIFEST || './published-manifest.json'),
  siteUrl: (process.env.SITE_URL || 'https://hammadansari.com.np').replace(/\/+$/, ''),
  // Where the published contact form posts. Empty means "same address as the
  // page", which works while this process still serves the public domain.
  publicApiUrl: (process.env.PUBLIC_API_URL || (process.env.WEB_ROOT ? process.env.CMS_URL || 'https://app.hammadansari.com.np' : '')).replace(/\/+$/, ''),

  // Deliberately NOT under uploadsDir (which is served publicly at
  // /uploads) — email attachments are only readable through the
  // authenticated CMS download route in routes/sections.js.
  emailAttachmentsDir: path.resolve(serverRoot, process.env.EMAIL_ATTACHMENTS_DIR || './email-attachments'),
};
