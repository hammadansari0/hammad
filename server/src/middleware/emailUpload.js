import multer from 'multer';

// Attachments are sent straight through to nodemailer and never written to
// disk or served publicly — memory storage keeps this simple and avoids
// exposing outgoing-email attachments via the public /uploads static route.
export const emailUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 5 },
});
