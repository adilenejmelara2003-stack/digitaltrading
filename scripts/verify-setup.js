// Quick verification script to check if Supabase is configured
// Run: node scripts/verify-setup.js

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const rootDir = join(__dirname, '..');

console.log('🔍 Verifying Supabase Setup...\n');

// Check if .env exists
try {
  const envContent = readFileSync(join(rootDir, '.env'), 'utf8');
  console.log('✅ .env file exists');
  
  // Check for required variables
  const hasUrl = envContent.includes('VITE_SUPABASE_URL') && 
                 !envContent.includes('your-project-id');
  const hasKey = envContent.includes('VITE_SUPABASE_PUBLISHABLE_KEY') && 
                 !envContent.includes('your-anon-key');
  
  if (hasUrl && hasKey) {
    console.log('✅ Environment variables are configured');
  } else {
    console.log('⚠️  Environment variables may not be set correctly');
    console.log('   Make sure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are set');
  }
} catch (err) {
  console.log('❌ .env file not found');
  console.log('   Create a .env file in the root directory with:');
  console.log('   VITE_SUPABASE_URL=https://your-project-id.supabase.co');
  console.log('   VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key-here');
}

// Check migrations
const migrationsDir = join(rootDir, 'supabase', 'migrations');
try {
  const { readdirSync } = await import('fs/promises');
  const migrations = await readdirSync(migrationsDir);
  console.log(`\n✅ Found ${migrations.length} migration files`);
  console.log('   Make sure to run all migrations in Supabase SQL Editor');
} catch (err) {
  console.log('\n⚠️  Could not check migrations directory');
}

console.log('\n📋 Next Steps:');
console.log('1. Make sure .env file has your Supabase credentials');
console.log('2. Run all migrations in Supabase SQL Editor');
console.log('3. Run: npm install');
console.log('4. Run: npm run dev');
console.log('\nFor detailed instructions, see SETUP.md');

