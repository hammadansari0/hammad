import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { sendContactEmails } from '../email/sendContactEmails.js';
import { loadContent } from '../content/store.js';
import { loadRenderer } from '../content/publisher.js';
import { config } from '../config.js';
import { notify } from '../mail/push.js';
import { likeLimiter, listLikes, setLike } from './likes.js';

export const publicRouter = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

publicRouter.get('/sections', async (req, res) => {
  try {
    const [sectionRows] = await pool.query(
      `SELECT s.id, s.\`key\`, s.type, s.title, s.sort_order AS sortOrder, sc.content
       FROM sections s
       JOIN section_content sc ON sc.section_id = s.id
       WHERE s.is_visible = 1
       ORDER BY s.sort_order ASC`
    );

    const [settingsRows] = await pool.query('SELECT content FROM site_settings WHERE id = 1');

    res.json({
      siteSettings: settingsRows[0] ? JSON.parse(settingsRows[0].content) : null,
      sections: sectionRows.map((s) => ({ ...s, content: JSON.parse(s.content) })),
    });
  } catch (err) {
    console.error('GET /api/sections failed:', err);
    res.status(500).json({ error: 'Failed to load site content' });
  }
});

// Used only by `npm run dev` in web/, which has no pre-rendered page to read.
publicRouter.get('/site', async (req, res) => {
  try {
    const { routeData } = await loadRenderer();
    res.json(routeData(await loadContent(), String(req.query.path || '/')));
  } catch (err) {
    console.error('GET /api/site failed:', err);
    res.status(500).json({ error: 'Failed to load site content' });
  }
});

// Once the site is static files, its contact form posts here from the public
// domain, which the browser only allows if we name that origin.
function allowSiteOrigin(req, res, next) {
  const origins = [config.siteUrl, config.siteUrl.replace('://', '://www.')];
  const { origin } = req.headers;
  res.vary('Origin');
  if (origins.includes(origin)) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
}

publicRouter.options('/contact', allowSiteOrigin);
publicRouter.options('/likes/:slug', allowSiteOrigin);
publicRouter.get('/likes', allowSiteOrigin, listLikes);
publicRouter.post('/likes/:slug', allowSiteOrigin, likeLimiter, setLike);

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many messages sent. Please try again later.' },
});

publicRouter.post('/contact', allowSiteOrigin, contactLimiter, async (req, res) => {
  const { name, email, message } = req.body ?? {};

  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'Name, email, and message are all required.' });
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  try {
    await pool.execute(
      'INSERT INTO contact_messages (name, email, message, ip_address) VALUES (?, ?, ?, ?)',
      [name.trim(), email.trim(), message.trim(), req.ip]
    );

    res.status(201).json({ success: true });

    notify([{ fromName: name.trim(), fromEmail: email.trim(), subject: 'New contact form message' }]).catch((err) =>
      console.error('Contact notification failed:', err.message)
    );

    sendContactEmails({
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
      submittedAt: new Date().toLocaleString('en-US', { timeZone: 'UTC' }) + ' UTC',
    }).catch((err) => console.error('sendContactEmails failed:', err));
  } catch (err) {
    console.error('POST /api/contact failed:', err);
    res.status(500).json({ error: 'Failed to submit message. Please try again.' });
  }
});
