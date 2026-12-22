import { Router } from 'express';
import { pool } from '../db.js';
import { loadContent } from '../content/store.js';
import { slugify } from '../content/schema.js';
import { buildCv, cvBlocks, missingKeywords, experienceKey, educationKey, dates } from '../cv/model.js';
import { renderDocx, renderPdf } from '../cv/render.js';

export const cvRouter = Router();

const wrap = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (err) {
    console.error(`${req.method} ${req.originalUrl} failed:`, err);
    res.status(500).json({ error: 'The CV request failed.' });
  }
};

const parse = (value) => (typeof value === 'string' ? JSON.parse(value) : value);

export function cleanSettings(input = {}) {
  const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : null);
  return {
    headline: String(input.headline ?? ''),
    summary: String(input.summary ?? ''),
    includePhone: input.includePhone !== false,
    excluded: strings(input.excluded) ?? [],
    projects: strings(input.projects),
  };
}

// What can be ticked, and the saved versions.
cvRouter.get('/', wrap(async (req, res) => {
  const content = await loadContent({ drafts: true });
  const [rows] = await pool.query('SELECT id, name, settings, is_public AS isPublic FROM cv_versions ORDER BY id');
  res.json({
    versions: rows.map((r) => ({ ...r, settings: parse(r.settings), isPublic: Boolean(r.isPublic) })),
    options: {
      experience: (content.experience?.items ?? []).map((e) => ({ key: `experience:${experienceKey(e)}`, label: `${e.role}, ${e.company} (${dates(e)})` })),
      education: (content.education?.items ?? []).map((e) => ({ key: `education:${educationKey(e)}`, label: `${e.degree}, ${e.institution}` })),
      skills: (content.skills?.groups ?? []).map((g) => ({ key: `skills:${g.label}`, label: g.label })),
      projects: (content.projects?.items ?? []).map((p) => ({ key: p.slug, label: p.name, featured: p.featured })),
    },
  });
}));

cvRouter.post('/check', wrap(async (req, res) => {
  const cv = buildCv(await loadContent({ drafts: true }), cleanSettings(req.body?.settings));
  const { pages } = await renderPdf(cv);
  res.json({
    pages,
    lines: cvBlocks(cv),
    projects: cv.projects.map((p) => p.title),
    missing: req.body?.jobDescription ? missingKeywords(req.body.jobDescription, cv) : [],
  });
}));

async function save(req, res) {
  const name = String(req.body?.name ?? '').trim().slice(0, 80);
  if (!name) return res.status(400).json({ error: 'Give this version a name.' });
  const settings = JSON.stringify(cleanSettings(req.body?.settings));
  const isPublic = req.body?.isPublic ? 1 : 0;
  let id = Number(req.params.id) || null;
  // Only one version can be the one offered on the website.
  if (isPublic) await pool.query('UPDATE cv_versions SET is_public = 0');
  if (id) {
    await pool.execute('UPDATE cv_versions SET name = ?, settings = ?, is_public = ? WHERE id = ?', [name, settings, isPublic, id]);
  } else {
    const [result] = await pool.execute('INSERT INTO cv_versions (name, settings, is_public) VALUES (?, ?, ?)', [name, settings, isPublic]);
    id = result.insertId;
  }
  res.json({ id, name, settings: JSON.parse(settings), isPublic: Boolean(isPublic) });
}

cvRouter.post('/', wrap(save));
cvRouter.put('/:id', wrap(save));
cvRouter.delete('/:id', wrap(async (req, res) => {
  await pool.execute('DELETE FROM cv_versions WHERE id = ?', [req.params.id]);
  res.json({ success: true });
}));

cvRouter.get('/:id/download.:format(pdf|docx)', wrap(async (req, res) => {
  const [[row]] = await pool.query('SELECT name, settings FROM cv_versions WHERE id = ?', [req.params.id]);
  if (!row) return res.status(404).json({ error: 'CV version not found.' });
  const cv = buildCv(await loadContent({ drafts: true }), parse(row.settings));
  const { format } = req.params;
  const file = `${slugify(cv.name) || 'cv'}-${slugify(row.name)}.${format}`;
  const buffer = format === 'pdf' ? (await renderPdf(cv)).buffer : await renderDocx(cv);
  res.set('Cache-Control', 'no-store').attachment(file).send(buffer);
}));
