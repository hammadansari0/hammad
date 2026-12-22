// Re-renders the site from published content: `npm run publish-site`.
// With --if-published (used by deploys) it does nothing until someone has
// published once from the CMS.
import { loadContent } from '../src/content/store.js';
import { publishSite, readManifest } from '../src/content/publisher.js';
import { publicCv } from '../src/cv/public.js';
import { pool } from '../src/db.js';

try {
  if (process.argv.includes('--if-published') && !(await readManifest())) {
    console.log('Nothing published yet; press Publish in the CMS first.');
  } else {
    const cv = await publicCv(await loadContent());
    console.log(`Published ${await publishSite(cv.content, cv.files)} files.`);
  }
} finally {
  await pool.end();
}
