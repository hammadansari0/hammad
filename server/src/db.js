import mysql from 'mysql2/promise';
import { config } from './config.js';

export const pool = mysql.createPool({
  ...(config.db.socketPath
    ? { socketPath: config.db.socketPath }
    : { host: config.db.host, port: config.db.port }),
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true,
});
