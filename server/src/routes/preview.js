import { Router } from 'express';
import { pool } from '../db.js';

// Draft-aware mirror of GET /api/sections, protected by requireAuth (mounted
// under /api/cms in index.js). Lets the CMS render "what publishing right
// now would look like" — each section uses its pending draft_content when
// present, falling back to the live content otherwise.
export const previewRouter = Router();

previewRouter.get('/sections', async (req, res) => {
  // The CMS iframes this endpoint to show "what publishing right now would
  // look like" — it must never be served from a cache (browser, or an
  // intermediate proxy/LiteSpeed layer in front of the app), or edits stop
  // showing up in the preview until the cache happens to expire.
  res.set('Cache-Control', 'no-store');
  try {
    const [sectionRows] = await pool.query(
      `SELECT s.id, s.\`key\`, s.type, s.title, s.sort_order AS sortOrder,
              COALESCE(sc.draft_content, sc.content) AS content
       FROM sections s
       JOIN section_content sc ON sc.section_id = s.id
       WHERE s.is_visible = 1
       ORDER BY s.sort_order ASC`
    );

    const [settingsRows] = await pool.query('SELECT content FROM site_settings WHERE id = 1');

    res.json({
      siteSettings: settingsRows[0]?.content ?? null,
      sections: sectionRows,
      preview: true,
    });
  } catch (err) {
    console.error('GET /api/cms/preview/sections failed:', err);
    res.status(500).json({ error: 'Failed to load preview content' });
  }
});
