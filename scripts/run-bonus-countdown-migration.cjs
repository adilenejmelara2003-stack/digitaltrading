// scripts/run-bonus-countdown-migration.cjs
// Usage: node scripts/run-bonus-countdown-migration.cjs
// Make sure to set PG_CONN, SUPABASE_DB_URL, or DATABASE_URL environment variable

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const MIGRATION_FILE = path.join(__dirname, '..', 'supabase', 'migrations', '20250101000003_add_bonus_countdown.sql');

async function run() {
  const conn = process.env.PG_CONN || process.env.SUPABASE_DB_URL || process.env.DATABASE_URL;
  if (!conn) {
    console.error('No Postgres connection string found.');
    console.error('Please set one of these environment variables:');
    console.error('  - PG_CONN');
    console.error('  - SUPABASE_DB_URL');
    console.error('  - DATABASE_URL');
    console.error('\nYou can get the connection string from Supabase Dashboard -> Settings -> Database -> Connection string');
    process.exit(1);
  }

  let sql;
  try {
    sql = fs.readFileSync(MIGRATION_FILE, 'utf8');
  } catch (err) {
    console.error('Failed to read migration file:', err.message);
    process.exit(1);
  }

  const client = new Client({ connectionString: conn });
  try {
    await client.connect();
    console.log('Connected to database, running migration...');
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log('✅ Migration applied successfully!');
    console.log('The bonus countdown feature is now active.');
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    try {
      await client.query('ROLLBACK');
      console.log('Transaction rolled back.');
    } catch (e) {
      console.error('Rollback error:', e.message);
    }
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();

