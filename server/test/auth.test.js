import './testEnv.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';

process.env.CMS_URL = 'https://cms.test.invalid/';
const { pool } = await import('../src/db.js');
const { getTransporter } = await import('../src/email/transporter.js');
const { authRouter } = await import('../src/routes/auth.js');
const { runMigrations } = await import('../migrations/run.js');
await runMigrations(pool);

async function setup(t) {
  await pool.execute('DELETE FROM admin_users');
  await pool.execute('INSERT INTO admin_users (id, username, password_hash) VALUES (1, ?, ?)', ['hammad', bcrypt.hashSync('old-password', 4)]);
  const mail = [];
  t.mock.method(getTransporter(), 'sendMail', async (m) => mail.push(m));

  const app = express().use(cookieParser(), express.json(), authRouter);
  const server = app.listen(0);
  t.after(() => server.close());

  const post = (path, body, headers = {}) =>
    fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  // The email is sent after the response, so give it a moment.
  const settle = () => new Promise((r) => setTimeout(r, 50));
  return { mail, post, settle };
}

const tokenIn = (message) => message.text.match(/#reset=([a-f0-9]{64})/)[1];

test('reset link sets a new password and works only once', async (t) => {
  const { mail, post, settle } = await setup(t);

  assert.equal((await post('/forgot-password', { username: 'hammad' })).status, 200);
  await settle();
  assert.equal(mail.length, 1);
  assert.equal(mail[0].to, 'owner@test.invalid');
  assert.ok(mail[0].text.includes('https://cms.test.invalid/#reset='));
  const token = tokenIn(mail[0]);
  const [[stored]] = await pool.query('SELECT token_hash AS hash FROM password_resets');
  assert.notEqual(stored.hash, token, 'raw token must not be stored');

  assert.equal((await post('/reset-password', { token, newPassword: 'new-password' })).status, 200);
  assert.equal((await post('/reset-password', { token, newPassword: 'another-one' })).status, 400);
  assert.equal((await post('/login', { username: 'hammad', password: 'old-password' })).status, 401);
  assert.equal((await post('/login', { username: 'hammad', password: 'new-password' })).status, 200);
});

test('unknown username looks the same and sends nothing', async (t) => {
  const { mail, post, settle } = await setup(t);
  const res = await post('/forgot-password', { username: 'nobody' });
  await settle();
  assert.deepEqual([res.status, await res.json(), mail.length], [200, { success: true }, 0]);
});

test('only one reset email a minute', async (t) => {
  const { mail, post, settle } = await setup(t);
  await post('/forgot-password', { username: 'hammad' });
  await settle();
  await post('/forgot-password', { username: 'hammad' });
  await settle();
  assert.equal(mail.length, 1);
});

test('expired and malformed tokens are rejected', async (t) => {
  const { mail, post, settle } = await setup(t);
  await post('/forgot-password', { username: 'hammad' });
  await settle();
  await pool.execute('UPDATE password_resets SET expires_at = ?', [new Date(Date.now() - 1000)]);

  assert.equal((await post('/reset-password', { token: tokenIn(mail[0]), newPassword: 'new-password' })).status, 400);
  assert.equal((await post('/reset-password', { token: ['x'], newPassword: 'new-password' })).status, 400);
  assert.equal((await post('/reset-password', { token: 'abc', newPassword: 'short' })).status, 400);
});

test('wrong current password is a 400, so the CMS does not log out', async (t) => {
  const { post } = await setup(t);
  const login = await post('/login', { username: 'hammad', password: 'old-password' });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const res = await post('/change-password', { currentPassword: 'wrong', newPassword: 'new-password' }, { cookie });
  assert.equal(res.status, 400);
});
