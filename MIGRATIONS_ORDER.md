# Database Migrations - Execution Order

Run these migrations in the exact order listed below. Each migration builds on the previous one.

## Migration Files (in order):

1. **20251029204846_6ecdbcda-a2cd-4483-a0d6-3a2373fe9c75.sql**
   - Creates core tables: profiles, user_roles, wallets, transactions, p2p_offers, p2p_trades
   - Sets up basic RLS policies
   - Creates triggers and functions

2. **20251030141002_7e0e7adf-eb91-468d-b986-340be68c36bb.sql**
   - Creates platform_settings table
   - Creates bonuses and user_bonuses tables
   - Creates withdrawal_requirements table
   - Sets up RLS policies for these tables

3. **20251031193642_19182d9e-abe8-41a9-a849-acfe07ed777d.sql**
   - Creates coins table for admin price management
   - Creates withdrawal_requests table
   - Sets up RLS policies

4. **20250101000000_add_exchange_name_setting.sql**
   - Adds exchange_name to platform_settings

5. **20250101000001_add_default_payment_methods.sql**
   - Creates payment_methods table
   - Creates deposit_addresses table
   - Inserts default payment methods

6. **20250101000002_fix_p2p_offers_rls.sql**
   - Fixes RLS policies for p2p_offers table

7. **20251105000000_add_kyc_telegram_fields.sql**
   - Adds KYC and Telegram fields to profiles

8. **20251105013000_add_p2p_trade_fields.sql**
   - Adds payment_address and cancelled_at to p2p_trades

9. **20251116_add_giftcard_serials.sql**
   - Creates gift_cards table and related structures

10. **20250101000003_add_bonus_countdown.sql**
    - Adds bonus_countdown_reset_at to profiles
    - Creates countdown initialization function and trigger

## Quick Copy-Paste for SQL Editor

You can copy all migrations at once and run them, or run them one by one. If running all at once, make sure to separate each migration with a comment like:

```sql
-- Migration 1: Core tables
[content of migration 1]

-- Migration 2: Platform settings
[content of migration 2]

-- etc...
```

## Verification

After running all migrations, verify by checking:

1. Tables exist: profiles, wallets, bonuses, user_bonuses, etc.
2. Functions exist: has_role, initialize_bonus_countdown, etc.
3. Triggers exist: trigger_initialize_bonus_countdown, etc.
4. RLS is enabled on all tables

You can check this in Supabase Dashboard → **Table Editor** and **Database** → **Functions**.

