require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const MIGRATION_FILE = path.join(__dirname, '..', 'supabase', 'migrations', '20251116_add_giftcard_serials.sql');
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('Missing DATABASE_URL in environment. Set DATABASE_URL in server/.env to your Postgres connection string.');
  process.exit(1);
}

(async () => {
  try {
    const sql = fs.readFileSync(MIGRATION_FILE, 'utf8');
    const client = new Client({ connectionString: DATABASE_URL });
    await client.connect();
    console.log('Connected to database, running migration...');
    await client.query('BEGIN');
    // Split on semicolon to run separate statements, but keep simple - run whole file as one query if possible
    await client.query(sql);
    await client.query('COMMIT');
    console.log('Migration applied successfully.');
    await client.end();
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    try { console.log('Attempting to rollback...'); } catch(e){}
    process.exit(2);
  }
})();
