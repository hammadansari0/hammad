import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { config } from '../config.js';
import { requireAuth } from '../middleware/auth.js';
import { getTransporter } from '../email/transporter.js';
import { renderResetPasswordEmail } from '../email/templates/resetPasswordEmail.js';

export const authRouter = Router();

const TOKEN_EXPIRY = '1h';
const COOKIE_MAX_AGE = 60 * 60 * 1000; // 1 hour — matches TOKEN_EXPIRY
const RESET_MINUTES = 30;

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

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

// Always answers the same way for a known and an unknown username, so the
// form can't be used to find out which usernames exist.
authRouter.post('/forgot-password', async (req, res) => {
  const { username } = req.body ?? {};
  if (typeof username !== 'string' || !username.trim()) {
    return res.status(400).json({ error: 'Username is required.' });
  }

  const transporter = getTransporter();
  if (!transporter || !config.recoveryEmail) {
    return res.status(503).json({ error: 'Password reset email is not configured.' });
  }

  try {
    const [rows] = await pool.execute('SELECT id FROM admin_users WHERE username = ?', [username.trim()]);
    res.json({ success: true });

    const user = rows[0];
    if (!user) return;

    // At most one email a minute, so the form can't be used to flood the inbox.
    const [recent] = await pool.execute(
      `SELECT id FROM password_resets WHERE user_id = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 minute') LIMIT 1`,
      [user.id]
    );
    if (recent.length) return;

    const token = crypto.randomBytes(32).toString('hex');
    await pool.execute(
      `INSERT INTO password_resets (user_id, token_hash, expires_at)
       VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+${RESET_MINUTES} minutes'))`,
      [user.id, hashToken(token)]
    );

    // In the URL fragment, so the token never reaches server or proxy logs.
    const resetUrl = `${config.cmsUrl}/#reset=${token}`;
    await transporter.sendMail({
      from: `"Hammad Ansari CMS" <${config.smtp.user}>`,
      to: config.recoveryEmail,
      ...renderResetPasswordEmail({ resetUrl, minutes: RESET_MINUTES }),
    });
  } catch (err) {
    console.error('POST /api/cms/auth/forgot-password failed:', err);
    if (!res.headersSent) res.status(500).json({ error: 'Could not send the reset email.' });
  }
});

authRouter.post('/reset-password', async (req, res) => {
  const { token, newPassword } = req.body ?? {};
  if (typeof token !== 'string' || !token || typeof newPassword !== 'string') {
    return res.status(400).json({ error: 'Reset token and new password are required.' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  }

  let connection;
  try {
    const passwordHash = await bcrypt.hash(newPassword, 10);
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.execute(
      `SELECT user_id AS userId FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
      [hashToken(token)]
    );
    if (!rows[0]) {
      await connection.rollback();
      return res.status(400).json({ error: 'This reset link is invalid or has expired. Request a new one.' });
    }

    await connection.execute('UPDATE admin_users SET password_hash = ? WHERE id = ?', [passwordHash, rows[0].userId]);
    // Burns this link and any other one still outstanding.
    await connection.execute(`UPDATE password_resets SET used_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE user_id = ? AND used_at IS NULL`, [
      rows[0].userId,
    ]);
    await connection.commit();
    res.json({ success: true });
  } catch (err) {
    await connection?.rollback().catch(() => {});
    console.error('POST /api/cms/auth/reset-password failed:', err);
    res.status(500).json({ error: 'Failed to reset password.' });
  } finally {
    connection?.release();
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
      // 400, not 401: the CMS treats any 401 as an expired session and logs out.
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.execute('UPDATE admin_users SET password_hash = ? WHERE id = ?', [newHash, user.id]);

    res.json({ success: true });
  } catch (err) {
    console.error('POST /api/cms/auth/change-password failed:', err);
    res.status(500).json({ error: 'Failed to change password.' });
  }
});
