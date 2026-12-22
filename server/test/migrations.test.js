import './testEnv.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const { runMigrations } = await import('../migrations/run.js');
const { openDatabase } = await import('../src/db.js');

test('runs pending files in order, once each, and rolls a failure back', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mig-'));
  fs.writeFileSync(path.join(dir, '002_b.sql'), 'INSERT INTO t VALUES (2);');
  fs.writeFileSync(path.join(dir, '001_a.sql'), 'CREATE TABLE t (n); -- trailing comment');
  const db = openDatabase(':memory:');

  assert.deepEqual(await runMigrations(db, dir), ['001_a.sql', '002_b.sql']);
  assert.deepEqual(await runMigrations(db, dir), []);

  fs.writeFileSync(path.join(dir, '003_c.sql'), 'INSERT INTO t VALUES (3); BROKEN;');
  await assert.rejects(runMigrations(db, dir));
  const [rows] = await db.query('SELECT n FROM t');
  assert.deepEqual(rows.map((r) => r.n), [2]);
  fs.rmSync(dir, { recursive: true });
});
