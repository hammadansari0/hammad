import { Router } from 'express';
import { config } from '../config.js';
import * as store from '../content/store.js';
import { loadRenderer } from '../content/publisher.js';
import { GoogleError, readKey, removeKey, saveKey } from '../google/client.js';
import { indexReport, searchReport, visitorReport } from '../google/report.js';

export const seoRouter = Router();

// Google is slow and rate limited, so answers are reused for a while.
const cache = new Map();
async function cached(name, minutes, refresh, work) {
  const hit = cache.get(name);
  if (!refresh && hit && hit.expires > Date.now()) return hit.value;
  const value = await work();
  cache.set(name, { value, expires: Date.now() + minutes * 60000 });
  return value;
}

// One part failing must not blank the rest of the dashboard.
const part = (work) => work.then((data) => ({ data }), (err) => ({ error: err.message }));

const status = async () => ({ email: (await readKey())?.client_email ?? null });

seoRouter.get('/google', async (req, res) => {
  res.json(await status());
});

seoRouter.put('/google', async (req, res) => {
  try {
    await saveKey(req.body?.key);
    cache.clear();
    res.json(await status());
  } catch (err) {
    if (err instanceof GoogleError) return res.status(400).json({ error: err.message });
    console.error('Saving the Google key failed:', err.message);
    res.status(500).json({ error: 'Could not reach Google. Try again.' });
  }
});

seoRouter.delete('/google', async (req, res) => {
  await removeKey();
  cache.clear();
  res.json(await status());
});

seoRouter.get('/dashboard', async (req, res) => {
  const days = [7, 28, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 28;
  const refresh = req.query.refresh === '1';
  if (!(await readKey())) return res.status(409).json({ error: 'Google is not connected.' });
  const [search, visitors] = await Promise.all([
    part(cached(`search:${days}`, 60, refresh, () => searchReport(config.siteUrl, days))),
    part(cached(`visitors:${days}`, 60, refresh, () => visitorReport(config.siteUrl, days))),
  ]);
  res.json({ days, search, visitors });
});

// Separate from the rest: it asks Google about one page at a time.
seoRouter.get('/indexing', async (req, res) => {
  if (!(await readKey())) return res.status(409).json({ error: 'Google is not connected.' });
  res.json(
    await part(
      cached('indexing', 360, req.query.refresh === '1', async () => {
        const { renderSite, template } = await loadRenderer();
        const sitemap = renderSite(await store.loadContent(), { template, siteUrl: config.siteUrl })['sitemap.xml'];
        const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).slice(0, 100);
        return indexReport(config.siteUrl, urls);
      })
    )
  );
});
