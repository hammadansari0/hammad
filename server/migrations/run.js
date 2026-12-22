// Applies every migrations/*.sql file that has not run yet, in name order, each
// in its own transaction, and records it in schema_migrations. `npm run migrate`
//
// The first run on a server that still has the MySQL settings also copies the
// old data across. MySQL is only read, never changed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../src/config.js';
import { pool } from '../src/db.js';
import { importSections } from '../src/content/convert.js';
import { addLegalPages } from '../src/content/legal.js';
import { addBlog } from '../src/content/blog.js';
import { copyFromMysql } from './fromMysql.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function runMigrations(db, dir = __dirname) {
  await db.exec(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       name TEXT NOT NULL PRIMARY KEY,
       applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
     )`
  );

  const [rows] = await db.query('SELECT name FROM schema_migrations');
  const applied = new Set(rows.map((r) => r.name));
  const pending = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql') && !applied.has(f))
    .sort();

  for (const file of pending) {
    console.log(`Applying ${file}...`);
    const script = fs.readFileSync(path.join(dir, file), 'utf8');
    try {
      await db.exec(`BEGIN; ${script}\n; COMMIT;`);
    } catch (err) {
      await db.exec('ROLLBACK').catch(() => {});
      throw err;
    }
    await db.execute('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
  }
  return pending;
}

export async function importContent(db) {
  const connection = await db.getConnection();
  try {
    return await importSections(connection);
  } finally {
    connection.release();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(`Database: ${config.dbPath}`);
  try {
    const done = await runMigrations(pool);
    console.log(done.length ? `Applied ${done.length} migration(s).` : 'Nothing to apply.');
    if (config.mysql) await copyFromMysql(pool, config.mysql);
    if (await importContent(pool)) console.log('Copied the old sections into the new content model.');
    if (await addLegalPages(pool, config.siteUrl)) console.log('Added the Privacy Policy and Terms of Service pages.');
    if (await addBlog(pool)) console.log('Added the Blog page and its first posts.');
  } finally {
    await pool.end();
  }
}
