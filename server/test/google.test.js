import './testEnv.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gkey-')), 'cms.sqlite');
const { google, readKey, removeKey, saveKey, GoogleError } = await import('../src/google/client.js');
const { indexReport, searchReport, visitorReport } = await import('../src/google/report.js');

const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
const key = { type: 'service_account', client_email: 'sa@test.invalid', private_key: privateKey, token_uri: 'https://evil.invalid/token' };
const reply = (body, ok = true) => ({ ok, status: ok ? 200 : 400, json: async () => body });

test('a key is kept only if Google accepts it, and never sent anywhere else', async () => {
  await assert.rejects(saveKey({ type: 'authorized_user' }), GoogleError);
  await assert.rejects(saveKey({ type: 'constructor' }), GoogleError);
  await assert.rejects(saveKey(key, async () => reply({ error: 'invalid_grant' }, false)), /invalid_grant/);
  assert.equal(await readKey(), null);
  const calls = [];
  await saveKey(key, async (url) => (calls.push(url), reply({ access_token: 't', expires_in: 3600 })));
  assert.deepEqual(calls, ['https://oauth2.googleapis.com/token']);
  assert.equal((await readKey()).client_email, 'sa@test.invalid');
  assert.deepEqual(await google('https://x.invalid', null, async (url, o) => reply({ auth: o.headers.Authorization })), { auth: 'Bearer t' });
  await removeKey();
  assert.equal(await readKey(), null);
});

const today = new Date('2026-03-15T12:00:00Z');
const site = 'https://example.test';

test('search totals compare with the period before, weighting position', async () => {
  const api = async (url, body) => {
    if (url.endsWith('/sites')) return { siteEntry: [{ siteUrl: 'https://example.test/', permissionLevel: 'siteFullUser' }] };
    if (url.endsWith('/sitemaps')) return { sitemap: [{ path: 's.xml', errors: '0' }] };
    if (body.dimensions[0] !== 'date') return { rows: [] };
    return { rows: [['2026-03-02', 1, 10, 9], ['2026-03-14', 2, 90, 2], ['2026-03-15', 0, 10, 12]].map(([d, clicks, impressions, position]) => ({ keys: [d], clicks, impressions, position })) };
  };
  const out = await searchReport(site, 7, { api, today });
  assert.deepEqual(out.totals, { clicks: 2, impressions: 100, ctr: 0.02, position: 3 });
  assert.equal(out.previous.clicks, 1);
  assert.deepEqual(out.daily.map((d) => d.date), ['2026-03-09', '2026-03-10', '2026-03-11', '2026-03-12', '2026-03-13', '2026-03-14', '2026-03-15']);
  await assert.rejects(searchReport('https://other.test', 7, { api, today }), /Add its email/);
});

test('visitor figures come from the property of this site', async () => {
  const asked = [];
  const row = (dims, ...values) => ({ dimensionValues: dims.map((value) => ({ value })), metricValues: values.map((v) => ({ value: String(v) })) });
  const api = async (url, body) => {
    if (url.endsWith('accountSummaries')) return { accountSummaries: [{ propertySummaries: [{ property: 'properties/1' }, { property: 'properties/2' }] }] };
    if (url.endsWith('dataStreams')) return { dataStreams: [{ webStreamData: { defaultUri: url.includes('/2/') ? site : 'https://else.invalid' } }] };
    asked.push(url);
    if (body.dateRanges.length === 2) return { rows: [row(['current'], 5, 7, 9), row(['previous'], 1, 2, 3)] };
    if (body.dimensions[0].name === 'date') return { rows: [row(['20260315'], 4)] };
    return {};
  };
  const out = await visitorReport(site, 7, { api, today });
  assert.ok(asked.every((url) => url.includes('properties/2:runReport')));
  assert.deepEqual(out.totals, { visitors: 5, sessions: 7, views: 9 });
  assert.equal(out.previous.views, 3);
  assert.equal(out.daily.at(-1).visitors, 4);
});

test('index status is reported per page', async () => {
  const api = async (url, body) =>
    url.endsWith('/sites')
      ? { siteEntry: [{ siteUrl: 'sc-domain:example.test', permissionLevel: 'siteOwner' }] }
      : { inspectionResult: { indexStatusResult: { verdict: body.inspectionUrl.endsWith('/a/') ? 'PASS' : 'NEUTRAL', coverageState: 'x' } } };
  const out = await indexReport(site, [`${site}/a/`, `${site}/b/`], { api });
  assert.deepEqual(out.map((p) => p.indexed), [true, false]);
});

test('a Google sign-in is accepted only if it is read-only', async () => {
  const file = { type: 'authorized_user', client_id: 'c', client_secret: 's', refresh_token: 'r', token_uri: 'https://evil.invalid' };
  const google = (scope) => async (url, o) => {
    assert.equal(url, 'https://oauth2.googleapis.com/token');
    assert.equal(o.body.get('grant_type'), 'refresh_token');
    return reply({ access_token: 't', expires_in: 3600, scope });
  };
  const base = 'https://www.googleapis.com/auth/';
  for (const scope of ['webmasters', 'analytics.edit', 'analytics']) {
    await assert.rejects(saveKey(file, google(base + scope)), /read-only/);
  }
  assert.equal(await readKey(), null);
  assert.equal(await saveKey(file, google(`${base}webmasters.readonly ${base}analytics.readonly`)), 'a read-only Google sign-in');
  await removeKey();
});
