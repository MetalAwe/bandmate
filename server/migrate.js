// Brings an existing MariaDB database up to the schema the server expects.
// Safe to run more than once: each change is skipped if already applied.
//
//   node migrate.js
require('dotenv').config();
const { pool } = require('./db');

const steps = [
  // Location for rough distances on cards (see lib/distance.js).
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS location_lat DOUBLE NULL AFTER age",
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS location_lon DOUBLE NULL AFTER location_lat",
];

(async () => {
  let conn;
  try {
    conn = await pool.getConnection();
    for (const sql of steps) {
      await conn.query(sql);
      console.log('OK:', sql);
    }
    console.log('Database is up to date.');
  } catch (error) {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  } finally {
    if (conn) conn.release();
    await pool.end();
  }
})();
