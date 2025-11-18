# 🚀 Complete Setup Guide for New Supabase Project

Follow these steps to set up this project with your new Supabase project.

## Step 1: Get Your Supabase Credentials

1. Go to your [Supabase Dashboard](https://app.supabase.com)
2. Select your project (or create a new one)
3. Go to **Settings** → **API**
4. Copy the following values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon/public key** (starts with `eyJ...`)
   - **service_role key** (starts with `eyJ...` - KEEP THIS SECRET!)

## Step 2: Create Environment Files

### For Frontend (Root Directory)

1. Create a file named `.env` in the root directory
2. Copy the contents from `.env.example` and fill in your values:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key-here
```

### For Server (Optional - only if using admin server)

1. Create a file named `.env` in the `server/` directory
2. Copy the contents from `server/.env.example` and fill in your values:

```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
PORT=4001
```

## Step 3: Run Database Migrations

You need to run all migrations in order. There are two ways to do this:

### Option A: Using Supabase SQL Editor (Recommended - EASIEST!)

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Click **New Query**
4. Open the file: `supabase/migrations/00_COMPLETE_SETUP.sql`
5. Copy ALL the SQL content (it's one big file with everything)
6. Paste into SQL Editor
7. Click **Run** (or press Ctrl+Enter)

**That's it!** One file sets up your entire database. No need to run multiple files.

### Option B: Using Migration Script (Requires Database Connection String)

1. Get your database connection string from Supabase Dashboard → **Settings** → **Database** → **Connection string** (URI mode)
2. Set it as an environment variable:

   **PowerShell:**
   ```powershell
   $env:PG_CONN = "postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres"
   ```

   **Command Prompt:**
   ```cmd
   set PG_CONN=postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres
   ```

3. Run the migration script:
   ```bash
   node scripts/run-bonus-countdown-migration.cjs
   ```

   Note: This only runs the bonus countdown migration. You'll still need to run the others via SQL Editor.

### Option C: Using Admin UI (After initial setup)

1. Start the development server (see Step 4)
2. Log in as admin
3. Go to **Admin Settings** → **Database Migrations** tab
4. Click **Copy SQL to Clipboard** and paste into Supabase SQL Editor

**Note:** For a fresh setup, use the single file `00_COMPLETE_SETUP.sql` instead - it's much easier!

## Step 4: Install Dependencies

1. Install frontend dependencies:
   ```bash
   npm install
   ```

2. (Optional) Install server dependencies if using admin server:
   ```bash
   cd server
   npm install
   cd ..
   ```

## Step 5: Start the Development Server

```bash
npm run dev
```

The app will start at `http://localhost:5173` (or another port if 5173 is busy).

## Step 6: Create Your First Admin User

1. Go to the app and click **Sign Up**
2. Create a new account
3. Go to your Supabase Dashboard → **Authentication** → **Users**
4. Find your user and note the User ID
5. Go to **Table Editor** → **user_roles** table
6. Click **Insert** → **Insert row**
7. Add:
   - `user_id`: (paste your User ID)
   - `role`: `admin`
8. Click **Save**

Now you can log in and access the admin panel!

## Step 7: Verify Setup

1. ✅ Check that you can log in
2. ✅ Check that admin panel is accessible (should see admin menu items)
3. ✅ Check Dashboard loads without errors
4. ✅ Check that bonus countdown appears (if migration was run)

## Troubleshooting

### "Invalid API key" error
- Make sure your `.env` file is in the root directory
- Restart the dev server after creating/updating `.env`
- Check that you copied the correct keys from Supabase

### "relation does not exist" error
- You haven't run all migrations yet
- Go back to Step 3 and run all migration files

### "permission denied" errors
- Check Row Level Security (RLS) policies
- Make sure you've set up admin user correctly (Step 6)

### Migration errors
- Make sure you're running migrations in order
- Some migrations depend on previous ones
- Check Supabase logs for detailed error messages

## Next Steps

- Configure platform settings in **Admin Settings**
- Set up deposit addresses for crypto wallets
- Configure payment methods
- Customize exchange name and branding

## Need Help?

- Check Supabase Dashboard logs for database errors
- Check browser console for frontend errors
- Verify all environment variables are set correctly
- Make sure all migrations have been run successfully

