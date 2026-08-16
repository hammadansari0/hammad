import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { sendContactEmails } from '../email/sendContactEmails.js';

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
      siteSettings: settingsRows[0]?.content ?? null,
      sections: sectionRows,
    });
  } catch (err) {
    console.error('GET /api/sections failed:', err);
    res.status(500).json({ error: 'Failed to load site content' });
  }
});

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many messages sent. Please try again later.' },
});

publicRouter.post('/contact', contactLimiter, async (req, res) => {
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
