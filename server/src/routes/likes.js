// Likes on blog posts. No accounts: a visitor is a keyed hash of their address.
import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { pool } from '../db.js';
import { loadContent } from '../content/store.js';

const visitorOf = (req) => crypto.createHmac('sha256', config.jwtSecret).update(`like:${req.ip ?? ''}`).digest('hex');

export const likeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many likes at once. Please try again later.' },
});

export async function listLikes(req, res) {
  try {
    const [rows] = await pool.query('SELECT slug, COUNT(*) AS count, MAX(visitor = ?) AS liked FROM post_likes GROUP BY slug', [visitorOf(req)]);
    res.set('Cache-Control', 'no-store');
    res.json({
      counts: Object.fromEntries(rows.map((r) => [r.slug, Number(r.count)])),
      liked: rows.filter((r) => Number(r.liked)).map((r) => r.slug),
    });
  } catch (err) {
    console.error('GET /api/likes failed:', err);
    res.status(500).json({ error: 'Failed to load likes.' });
  }
}

export async function setLike(req, res) {
  const { slug } = req.params;
  const liked = Boolean(req.body?.liked);
  try {
    const content = await loadContent();
    if (!content.blog?.items?.some((p) => p.slug === slug && !p.hidden)) return res.status(404).json({ error: 'No such post.' });
    const sql = liked ? 'INSERT OR IGNORE INTO post_likes (slug, visitor) VALUES (?, ?)' : 'DELETE FROM post_likes WHERE slug = ? AND visitor = ?';
    await pool.execute(sql, [slug, visitorOf(req)]);
    const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM post_likes WHERE slug = ?', [slug]);
    res.json({ count: Number(count), liked });
  } catch (err) {
    console.error('Saving a like failed:', err);
    res.status(500).json({ error: 'Your like was not saved.' });
  }
}
