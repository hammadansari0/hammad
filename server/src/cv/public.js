// The "Download CV" file on the website, if a version is marked public. The
// public copy never contains the phone number.
import { pool } from '../db.js';
import { buildCv } from './model.js';
import { renderPdf } from './render.js';

export async function publicCv(content) {
  const [rows] = await pool.query('SELECT settings FROM cv_versions WHERE is_public = 1 LIMIT 1');
  if (!rows[0]) return { content, files: {} };
  const settings = typeof rows[0].settings === 'string' ? JSON.parse(rows[0].settings) : rows[0].settings;
  // Location stays private on the site too.
  const profile = { ...content.profile, phone: '', location: '' };
  const { buffer } = await renderPdf(buildCv({ ...content, profile }, { ...settings, includePhone: false }));
  return { content: { ...content, cvUrl: '/cv.pdf' }, files: { 'cv.pdf': buffer } };
}
