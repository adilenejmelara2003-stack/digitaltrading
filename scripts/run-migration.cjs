// scripts/run-migration.cjs
// CommonJS version (useful for projects with "type": "module")
// Usage:
// 1) Install dependencies: npm install pg
// 2) Set PG_CONN to your Postgres connection string
//    PowerShell example: $env:PG_CONN = "postgresql://..."
// 3) Run: node scripts/run-migration.cjs

const { Client } = require('pg');

const sql = `
ALTER TABLE public.p2p_trades
  ADD COLUMN IF NOT EXISTS payment_address TEXT,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;
`;

async function run() {
  const conn = process.env.PG_CONN || process.env.SUPABASE_DB_URL || process.env.DATABASE_URL;
  if (!conn) {
    console.error('No Postgres connection string found. Set PG_CONN (or SUPABASE_DB_URL / DATABASE_URL) environment variable.');
    process.exit(1);
  }

  const client = new Client({ connectionString: conn });
  try {
    await client.connect();
    console.log('Connected to DB, running migration...');
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log('Migration applied successfully.');
  } catch (err) {
    console.error('Migration failed:', err);
    try { await client.query('ROLLBACK'); } catch (e) {}
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
