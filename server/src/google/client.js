// Read-only access to Google with a service account key that is uploaded in the
// CMS. The key is a file beside the database and is never sent back out.
import fs from 'node:fs/promises';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

const SCOPES = 'https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly';
// Fixed here: an uploaded file must not decide where a signed token is sent.
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

export class GoogleError extends Error {}

const keyFile = () => path.join(path.dirname(config.dbPath), 'google-key.json');
let token = null; // { value, expires }

export async function readKey() {
  try {
    return JSON.parse(await fs.readFile(keyFile(), 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

async function requestToken(key, fetcher) {
  let assertion;
  try {
    assertion = jwt.sign({ scope: SCOPES }, key.private_key, { algorithm: 'RS256', issuer: key.client_email, audience: TOKEN_URL, expiresIn: 3600 });
  } catch {
    throw new GoogleError('The private key in that file cannot be read.');
  }
  const res = await fetcher(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    signal: AbortSignal.timeout(20000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new GoogleError(`Google refused the key: ${body.error_description ?? body.error ?? res.status}`);
  return { value: body.access_token, expires: Date.now() + (body.expires_in - 60) * 1000 };
}

// The key is only kept if Google accepts it.
export async function saveKey(data, fetcher = fetch) {
  const { type, client_email: clientEmail, private_key: privateKey } = data ?? {};
  if (type !== 'service_account' || typeof clientEmail !== 'string' || typeof privateKey !== 'string') {
    throw new GoogleError('That is not a service account key file (JSON).');
  }
  const key = { type, client_email: clientEmail, private_key: privateKey };
  const fresh = await requestToken(key, fetcher);
  await fs.mkdir(path.dirname(keyFile()), { recursive: true });
  await fs.writeFile(keyFile(), JSON.stringify(key), { mode: 0o600 });
  token = fresh;
  return clientEmail;
}

export async function removeKey() {
  token = null;
  await fs.rm(keyFile(), { force: true });
}

// GET, or POST when there is a body.
export async function google(url, body, fetcher = fetch) {
  if (!token || token.expires < Date.now()) {
    const key = await readKey();
    if (!key) throw new GoogleError('Google is not connected.');
    token = await requestToken(key, fetcher);
  }
  const res = await fetcher(url, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token.value}`, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new GoogleError(data.error?.message ?? `Google answered ${res.status}.`);
  return data;
}
