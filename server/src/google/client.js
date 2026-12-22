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

// A service account signs its own request; a Google sign-in sends its refresh token.
function grant(key) {
  if (key.type === 'authorized_user') {
    return { grant_type: 'refresh_token', client_id: key.client_id, client_secret: key.client_secret, refresh_token: key.refresh_token };
  }
  try {
    const assertion = jwt.sign({ scope: SCOPES }, key.private_key, { algorithm: 'RS256', issuer: key.client_email, audience: TOKEN_URL, expiresIn: 3600 });
    return { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion };
  } catch {
    throw new GoogleError('The private key in that file cannot be read.');
  }
}

async function requestToken(key, fetcher) {
  const res = await fetcher(TOKEN_URL, { method: 'POST', body: new URLSearchParams(grant(key)), signal: AbortSignal.timeout(20000) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new GoogleError(`Google refused the key: ${body.error_description ?? body.error ?? res.status}`);
  return { value: body.access_token, scope: body.scope ?? '', expires: Date.now() + (body.expires_in - 60) * 1000 };
}

const FIELDS = {
  service_account: ['client_email', 'private_key'],
  authorized_user: ['client_id', 'client_secret', 'refresh_token'],
};

// What the CMS shows as "connected as".
export const keyName = (key) => key?.client_email ?? (key ? 'a read-only Google sign-in' : null);

// The key is only kept if Google accepts it, and only if it cannot change anything.
export async function saveKey(data, fetcher = fetch) {
  const fields = Object.hasOwn(FIELDS, data?.type) ? FIELDS[data.type] : null;
  if (!fields || !fields.every((name) => typeof data[name] === 'string' && data[name])) {
    throw new GoogleError('That is not a service account key or Google sign-in file (JSON).');
  }
  const key = Object.fromEntries([['type', data.type], ...fields.map((name) => [name, data[name]])]);
  const fresh = await requestToken(key, fetcher);
  if (fresh.scope.split(' ').some((s) => /\/auth\/(webmasters|analytics(\.edit)?)$/.test(s))) {
    throw new GoogleError('That sign-in can also change your Google data. Use a read-only one.');
  }
  await fs.mkdir(path.dirname(keyFile()), { recursive: true });
  await fs.writeFile(keyFile(), JSON.stringify(key), { mode: 0o600 });
  token = fresh;
  return keyName(key);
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
