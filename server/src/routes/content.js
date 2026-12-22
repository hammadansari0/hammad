import { Router } from 'express';
import * as store from '../content/store.js';
import { ContentError, DOC_KEYS, normalize } from '../content/schema.js';
import { loadRenderer, publishSite } from '../content/publisher.js';
import { redirectsAfterMove } from '../content/redirects.js';
import { analyze } from '../content/health.js';
import { publicCv } from '../cv/public.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';

const fail = (res, err, message) => {
  if (err instanceof ContentError) return res.status(400).json({ error: err.message });
  console.error(message, err);
  return res.status(500).json({ error: message });
};

const knownKey = (req, res, next) =>
  DOC_KEYS.includes(req.params.key) ? next() : res.status(404).json({ error: 'Unknown content.' });

export const contentRouter = Router();

contentRouter.get('/content', async (req, res) => {
  try {
    res.json(await store.listDocs());
  } catch (err) {
    fail(res, err, 'Failed to load content.');
  }
});

contentRouter.put('/content/:key', knownKey, async (req, res) => {
  try {
    res.json({ data: await store.saveDraft(req.params.key, req.body?.data), hasDraft: true });
  } catch (err) {
    fail(res, err, 'Failed to save.');
  }
});

contentRouter.post('/content/:key/discard', knownKey, async (req, res) => {
  try {
    await store.discardDraft(req.params.key);
    res.json((await store.listDocs())[req.params.key]);
  } catch (err) {
    fail(res, err, 'Failed to discard the draft.');
  }
});

// One page drawn from content that isn't saved yet, for the visual editor.
contentRouter.post('/preview-draft', async (req, res) => {
  try {
    const content = await store.loadContent({ drafts: true });
    for (const [key, data] of Object.entries(req.body?.docs ?? {})) {
      if (DOC_KEYS.includes(key)) content[key] = normalize(key, data);
    }
    const page = content.pages?.items?.[req.body?.pageIndex];
    if (!page) return res.status(404).json({ error: 'No such page.' });
    page.visible = true; // an unpublished page still has to be editable
    const { renderRoute, template } = await loadRenderer();
    const { html } = renderRoute(content, page.slug ? `/${page.slug}/` : '/', {
      template,
      siteUrl: config.siteUrl,
      base: '/api/cms/preview',
      preview: true,
    });
    res.json({ html });
  } catch (err) {
    fail(res, err, 'The page could not be drawn.');
  }
});

// Render first; drafts are only marked published once the files are written.
contentRouter.post('/publish', async (req, res) => {
  try {
    const content = await store.loadContent({ drafts: true });
    const redirects = redirectsAfterMove(await store.loadContent(), content);
    if (JSON.stringify(redirects) !== JSON.stringify(content.seo?.redirects ?? [])) {
      content.seo = await store.saveDraft('seo', { ...content.seo, redirects });
    }
    const cv = await publicCv(content);
    const files = await publishSite(cv.content, cv.files);
    await store.markPublished();
    res.json({ success: true, files });
  } catch (err) {
    fail(res, err, 'Publishing failed. The live site may be unchanged; check the server log.');
  }
});

// Renders the saved drafts and reports search problems, without publishing.
contentRouter.get('/seo/health', async (req, res) => {
  try {
    const { renderSite, template } = await loadRenderer();
    const files = renderSite(await store.loadContent({ drafts: true }), { template, siteUrl: config.siteUrl });
    const imageSizes = {};
    for (const [, name] of Object.values(files).join('').matchAll(/\/uploads\/([A-Za-z0-9._-]+)/g)) {
      imageSizes[name] ??= (await fs.stat(path.join(config.uploadsDir, name)).catch(() => null))?.size ?? 0;
    }
    res.json(analyze(files, { imageSizes }));
  } catch (err) {
    fail(res, err, 'Could not check the site.');
  }
});

// The site as it would look after publishing, rendered from saved drafts.
export const previewRouter = Router();

previewRouter.get('*', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const { renderRoute, template } = await loadRenderer();
    const { status, html } = renderRoute(await store.loadContent({ drafts: true }), req.path, {
      template,
      siteUrl: config.siteUrl,
      base: '/api/cms/preview',
      preview: true,
    });
    res.status(status).type('html').send(html);
  } catch (err) {
    console.error('Preview failed:', err);
    res.status(500).type('text').send('Preview failed. Has the website been built?');
  }
});
