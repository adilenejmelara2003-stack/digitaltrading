# 👤 How to Change User Role - Step by Step Guide

There are **two ways** to change a user's role. Choose the method that works best for you.

---

## Method 1: Using Admin UI (Easiest) ⭐

This is the recommended method if you already have admin access.

### Step 1: Log in as Admin
1. Open your application in the browser
2. Log in with an account that has **admin** role
3. Make sure you can see the admin menu items

### Step 2: Navigate to User Management
1. Click on **Admin** in the navigation menu
2. Click on **Users** (or go to `/admin/users`)

### Step 3: Find the User
1. You'll see a list of all users
2. Use the **search box** at the top to find a user by:
   - Their name
   - Their user ID

### Step 4: Change the Role
1. Find the user you want to change
2. Look for the **"Role"** dropdown on the right side of their card
3. Click the dropdown
4. Select the new role:
   - **User** - Regular user (default)
   - **Admin** - Administrator with full access
5. The role will update automatically
6. You'll see a success message: "User role updated successfully"

### Step 5: Verify
1. The user should log out and log back in
2. If changed to admin, they should now see admin menu items
3. If changed to user, admin menu items should disappear

---

## Method 2: Using Supabase Dashboard (Manual)

Use this method if:
- You don't have admin access yet
- You need to create the first admin user
- You prefer working directly with the database

### Step 1: Get the User ID
1. Go to your **Supabase Dashboard**
2. Navigate to **Authentication** → **Users**
3. Find the user you want to change
4. Click on the user to see their details
5. **Copy their User ID** (it's a long UUID like: `123e4567-e89b-12d3-a456-426614174000`)

### Step 2: Open Table Editor
1. In Supabase Dashboard, go to **Table Editor**
2. Find and click on the **`user_roles`** table

### Step 3: Check if Role Exists
1. Look at the table data
2. Search for the user_id you copied
3. **If a row exists:**
   - Click on the row
   - Click **Edit** (or double-click the role cell)
   - Change `role` from `user` to `admin` (or vice versa)
   - Click **Save**

4. **If no row exists:**
   - Click **Insert** → **Insert row**
   - Fill in:
     - `user_id`: Paste the User ID you copied
     - `role`: Select `admin` (or `user`)
   - Click **Save**

### Step 4: Verify
1. The user should log out and log back in
2. If changed to admin, they should see admin menu items
3. If changed to user, admin menu items should disappear

---

## Method 3: Using SQL Editor (Advanced)

For bulk changes or if you prefer SQL.

### Step 1: Get User ID
1. Go to Supabase Dashboard → **Authentication** → **Users**
2. Find the user and copy their User ID

### Step 2: Open SQL Editor
1. Go to **SQL Editor** in Supabase Dashboard
2. Click **New Query**

### Step 3: Run SQL

**To make a user an admin:**
```sql
-- Insert or update user role to admin
INSERT INTO public.user_roles (user_id, role)
VALUES ('YOUR_USER_ID_HERE', 'admin')
ON CONFLICT (user_id, role) 
DO UPDATE SET role = 'admin';
```

**To change admin back to user:**
```sql
-- Update user role to user
UPDATE public.user_roles
SET role = 'user'
WHERE user_id = 'YOUR_USER_ID_HERE';
```

**To remove admin role completely:**
```sql
-- Delete admin role (user becomes regular user)
DELETE FROM public.user_roles
WHERE user_id = 'YOUR_USER_ID_HERE' AND role = 'admin';
```

Replace `YOUR_USER_ID_HERE` with the actual User ID.

### Step 4: Click Run
1. Click the **Run** button (or press Ctrl+Enter)
2. You should see "Success. No rows returned"

---

## Available Roles

The system supports these roles:

- **`user`** - Regular user (default)
  - Can view and manage their own data
  - Cannot access admin features

- **`admin`** - Administrator
  - Full access to all features
  - Can manage users, settings, bonuses, etc.
  - Can access admin dashboard

- **`moderator`** - Moderator (if implemented)
  - Limited admin access
  - Can moderate content but not full admin

---

## Creating Your First Admin User

If you just set up the project and need to create the first admin:

### Quick Steps:
1. **Sign up** in your application (or use existing account)
2. Go to **Supabase Dashboard** → **Authentication** → **Users**
3. Find your user and **copy the User ID**
4. Go to **Table Editor** → **`user_roles`** table
5. Click **Insert** → **Insert row**
6. Set:
   - `user_id`: Your User ID
   - `role`: `admin`
7. Click **Save**
8. **Log out and log back in** to your app
9. You should now see admin menu items!

---

## Troubleshooting

### "Failed to update user role" error
- Make sure you're logged in as an admin
- Check that the `user_roles` table exists
- Verify RLS policies are set up correctly

### User still doesn't have admin access after change
- **Important:** User must **log out and log back in** for changes to take effect
- Clear browser cache if needed
- Check that the role was actually saved in the database

### Can't find user_roles table
- Make sure you ran the migration: `00_COMPLETE_SETUP.sql`
- Check that you're looking in the `public` schema

### User ID not found
- Make sure you copied the full UUID
- Check Authentication → Users to verify the user exists
- The user must have signed up at least once

---

## Quick Reference

**Admin UI Path:** `/admin/users`  
**Supabase Table:** `public.user_roles`  
**Required Fields:** `user_id` (UUID), `role` (enum: 'user', 'admin', 'moderator')

---

## Need Help?

- Check the browser console for errors
- Verify your admin role is working
- Make sure all migrations have been run
- Check Supabase Dashboard → Logs for database errors

