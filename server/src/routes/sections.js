import { Router } from 'express';
import { pool } from '../db.js';
import { upload } from '../middleware/upload.js';

export const cmsRouter = Router();

// ---- Media ----

cmsRouter.post('/media/upload', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded.' });
  }

  try {
    const urlPath = `/uploads/${req.file.filename}`;
    await pool.execute(
      'INSERT INTO media (filename, original_name, mime_type, size_bytes, url_path) VALUES (?, ?, ?, ?, ?)',
      [req.file.filename, req.file.originalname, req.file.mimetype, req.file.size, urlPath]
    );
    res.status(201).json({ url: urlPath });
  } catch (err) {
    console.error('POST /api/cms/media/upload failed:', err);
    res.status(500).json({ error: 'Failed to save uploaded file.' });
  }
});

// ---- Site settings ----

cmsRouter.get('/site-settings', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT content FROM site_settings WHERE id = 1');
    res.json(rows[0] ? JSON.parse(rows[0].content) : null);
  } catch (err) {
    console.error('GET /api/cms/site-settings failed:', err);
    res.status(500).json({ error: 'Failed to load site settings.' });
  }
});

cmsRouter.patch('/site-settings', async (req, res) => {
  const { content } = req.body ?? {};
  if (!content || typeof content !== 'object') {
    return res.status(400).json({ error: '`content` must be an object.' });
  }
  try {
    await pool.execute(
      'INSERT INTO site_settings (id, content) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET content = excluded.content',
      [JSON.stringify(content)]
    );
    res.json(content);
  } catch (err) {
    console.error('PATCH /api/cms/site-settings failed:', err);
    res.status(500).json({ error: 'Failed to update site settings.' });
  }
});
