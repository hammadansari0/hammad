// SQLite, through Node's built-in driver. Callers use the same small interface
// as before: query/execute resolve to [rows] or [{ insertId, affectedRows }].
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';

// Timestamps are stored as ISO 8601 UTC text, so they sort and compare as text.
const value = (v) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v instanceof Date ? v.toISOString() : v);

// An array parameter fills an `IN (?)` list.
function expand(sql, params) {
  if (!params.some(Array.isArray)) return [sql, params.map(value)];
  let i = 0;
  const flat = [];
  const text = sql.replace(/\?/g, () => {
    const p = params[i++];
    const list = Array.isArray(p) ? p : [p];
    flat.push(...list.map(value));
    return list.map(() => '?').join(', ');
  });
  return [text, flat];
}

export function openDatabase(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  // WAL and a wait time let the web app and the cron job share the file.
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON');

  const run = (sql, params = []) => {
    const [text, values] = expand(sql, params);
    const statement = db.prepare(text);
    if (/^\s*(SELECT|WITH|PRAGMA)\b/i.test(text)) return [statement.all(...values)];
    const result = statement.run(...values);
    return [{ insertId: Number(result.lastInsertRowid), affectedRows: Number(result.changes) }];
  };

  // There is one connection, so while a transaction is open everything else
  // waits; otherwise another request's statements would join it.
  let busy = Promise.resolve();
  const outside = async (sql, params) => {
    await busy;
    return run(sql, params);
  };

  async function getConnection() {
    const previous = busy;
    let unlock;
    busy = new Promise((resolve) => (unlock = resolve));
    await previous;
    let open = false;
    const end = (statement) => {
      if (open) db.exec(statement);
      open = false;
    };
    const inside = async (sql, params) => run(sql, params);
    return {
      query: inside,
      execute: inside,
      beginTransaction: async () => {
        db.exec('BEGIN IMMEDIATE');
        open = true;
      },
      commit: async () => end('COMMIT'),
      rollback: async () => end('ROLLBACK'),
      release: () => {
        end('ROLLBACK');
        unlock();
      },
    };
  }

  return {
    query: outside,
    execute: outside,
    getConnection,
    exec: async (script) => {
      await busy;
      db.exec(script);
    },
    end: async () => db.close(),
  };
}

export const pool = openDatabase(config.dbPath);
