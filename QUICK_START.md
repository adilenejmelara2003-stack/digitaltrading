# ⚡ Quick Start Guide

## 🎯 5-Minute Setup

### 1. Get Supabase Keys (2 minutes)

1. Open [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to **Settings** → **API**
4. Copy these 3 values:
   - Project URL: `https://xxxxx.supabase.co`
   - anon key: `eyJ...` (long string)
   - service_role key: `eyJ...` (long string - keep secret!)

### 2. Create .env File (1 minute)

Create a file named `.env` in the root folder with:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key-here
```

**Windows PowerShell:**
```powershell
New-Item -Path .env -ItemType File
notepad .env
```

**Windows CMD:**
```cmd
type nul > .env
notepad .env
```

### 3. Run Migration (2 minutes)

1. Go to Supabase Dashboard → **SQL Editor**
2. Click **New Query**
3. Open the file: `supabase/migrations/00_COMPLETE_SETUP.sql`
4. Copy ALL the SQL content
5. Paste into SQL Editor
6. Click **Run** (or press Ctrl+Enter)

That's it! One file sets up everything.

### 4. Install & Run (1 minute)

```bash
npm install
npm run dev
```

### 5. Create Admin User

1. Sign up in the app
2. Go to Supabase Dashboard → **Table Editor** → **user_roles**
3. Click **Insert row**
4. Add your user_id and set role = `admin`
5. Refresh the app - you now have admin access!

## ✅ Done!

Your app should now be running at `http://localhost:5173`

For detailed instructions, see [SETUP.md](./SETUP.md)

