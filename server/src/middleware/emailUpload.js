import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { config } from '../config.js';

fs.mkdirSync(config.emailAttachmentsDir, { recursive: true });

// Saved to disk (outside the public /uploads dir — see config.js) so they
// can be re-downloaded later from the CMS inbox, not just sent once via
// nodemailer.
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, config.emailAttachmentsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

export const emailUpload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 5 },
});
