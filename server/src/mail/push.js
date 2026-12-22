// Phone and desktop notifications for new mail. Off until VAPID keys are set.
import crypto from 'node:crypto';
import * as webpush from 'web-push';
import { pool } from '../db.js';
import { config } from '../config.js';

const { publicKey, privateKey } = config.vapid;
export const pushEnabled = Boolean(publicKey && privateKey);
if (pushEnabled) webpush.setVapidDetails(config.cmsUrl.replace(/^http:/, 'https:'), publicKey, privateKey);

const hash = (endpoint) => crypto.createHash('sha256').update(endpoint).digest('hex');

export async function subscribe(subscription) {
  await pool.execute('REPLACE INTO push_subscriptions (endpoint_hash, subscription) VALUES (?, ?)', [hash(subscription.endpoint), JSON.stringify(subscription)]);
}

export async function notify(messages) {
  if (!pushEnabled || !messages.length) return;
  const [first] = messages;
  const payload = JSON.stringify({
    title: messages.length === 1 ? first.fromName || first.fromEmail : `${messages.length} new emails`,
    body: messages.length === 1 ? first.subject : messages.map((m) => m.fromName || m.fromEmail).join(', ').slice(0, 120),
  });
  const [rows] = await pool.query('SELECT endpoint_hash AS id, subscription FROM push_subscriptions');
  for (const row of rows) {
    const subscription = typeof row.subscription === 'string' ? JSON.parse(row.subscription) : row.subscription;
    try {
      await webpush.sendNotification(subscription, payload);
    } catch (err) {
      // 404/410: the browser dropped this subscription.
      if ([404, 410].includes(err.statusCode)) await pool.execute('DELETE FROM push_subscriptions WHERE endpoint_hash = ?', [row.id]);
      else console.error('[mail] notification failed:', err.message);
    }
  }
}
