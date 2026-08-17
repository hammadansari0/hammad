import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { config } from '../config.js';
import { requireAuth } from '../middleware/auth.js';

export const authRouter = Router();

const TOKEN_EXPIRY = '1h';
const COOKIE_MAX_AGE = 60 * 60 * 1000; // 1 hour — matches TOKEN_EXPIRY

function cookieOptions() {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'strict',
    path: '/',
    ...(config.cookieDomain ? { domain: config.cookieDomain } : {}),
  };
}

function setAuthCookie(res, token) {
  res.cookie('cms_token', token, { ...cookieOptions(), maxAge: COOKIE_MAX_AGE });
}

authRouter.post('/login', async (req, res) => {
  const { username, password } = req.body ?? {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    const [rows] = await pool.execute('SELECT * FROM admin_users WHERE username = ?', [username]);
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const token = jwt.sign({ sub: user.id, username: user.username }, config.jwtSecret, {
      expiresIn: TOKEN_EXPIRY,
    });
    const { exp } = jwt.decode(token);

    setAuthCookie(res, token);
    res.json({ success: true, username: user.username, expiresAt: exp * 1000 });
  } catch (err) {
    console.error('POST /api/cms/auth/login failed:', err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

authRouter.post('/logout', (req, res) => {
  res.clearCookie('cms_token', cookieOptions());
  res.json({ success: true });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ username: req.user.username, expiresAt: req.user.exp * 1000 });
});

authRouter.post('/change-password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new password are required.' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  }

  try {
    const [rows] = await pool.execute('SELECT * FROM admin_users WHERE id = ?', [req.user.sub]);
    const user = rows[0];
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.execute('UPDATE admin_users SET password_hash = ? WHERE id = ?', [newHash, user.id]);

    res.json({ success: true });
  } catch (err) {
    console.error('POST /api/cms/auth/change-password failed:', err);
    res.status(500).json({ error: 'Failed to change password.' });
  }
});
