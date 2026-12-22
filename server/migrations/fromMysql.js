// One-time copy of the old MySQL data into the new SQLite database.

// Parents before the tables that point at them.
export const TABLES = [
  'admin_users', 'sections', 'section_content', 'site_settings', 'media', 'contact_messages', 'message_replies',
  'content_docs', 'cv_versions', 'notes', 'password_resets',
];

const convert = (v) => (v instanceof Date ? v.toISOString() : v !== null && typeof v === 'object' && !Buffer.isBuffer(v) ? JSON.stringify(v) : v);

// `source.query(sql)` resolves to [rows], as mysql2 does. All tables are copied
// in one transaction, and only into an empty database.
export async function copyTables(db, source) {
  const [[{ count }]] = await db.query('SELECT COUNT(*) AS count FROM admin_users');
  if (count > 0) return null;

  const [existing] = await source.query('SHOW TABLES');
  const present = new Set(existing.map((row) => Object.values(row)[0]));
  const connection = await db.getConnection();
  const copied = {};
  try {
    await connection.beginTransaction();
    for (const table of TABLES.filter((t) => present.has(t))) {
      const [columns] = await connection.query(`PRAGMA table_info(${table})`);
      const known = new Set(columns.map((c) => c.name));
      const [rows] = await source.query(`SELECT * FROM \`${table}\``);
      for (const row of rows) {
        const names = Object.keys(row).filter((n) => known.has(n));
        await connection.execute(
          `INSERT INTO ${table} (${names.map((n) => `"${n}"`).join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
          names.map((n) => convert(row[n]))
        );
      }
      const [[after]] = await connection.query(`SELECT COUNT(*) AS count FROM ${table}`);
      if (after.count !== rows.length) throw new Error(`${table}: copied ${after.count} of ${rows.length} rows`);
      copied[table] = rows.length;
    }
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
  return copied;
}

export async function copyFromMysql(db, settings) {
  const [[{ count }]] = await db.query('SELECT COUNT(*) AS count FROM admin_users');
  if (count > 0) return;
  const { default: mysql } = await import('mysql2/promise');
  const source = await mysql.createConnection(settings);
  try {
    console.log('Copying the MySQL data into SQLite...');
    console.table(await copyTables(db, source));
  } finally {
    await source.end();
  }
}
