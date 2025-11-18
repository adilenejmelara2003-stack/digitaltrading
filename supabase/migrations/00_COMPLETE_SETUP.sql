-- ============================================================================
-- COMPLETE DATABASE SETUP - Run this single file to set up everything
-- ============================================================================
-- This migration combines all migrations in the correct order.
-- Just copy and paste this entire file into Supabase SQL Editor and run it.
-- ============================================================================

-- ============================================================================
-- MIGRATION 1: Core Tables and Functions
-- ============================================================================

-- Create user role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- Create profiles table (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  phone TEXT,
  country TEXT,
  kyc_status TEXT DEFAULT 'pending' CHECK (kyc_status IN ('pending', 'approved', 'rejected')),
  two_fa_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create user_roles table
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Create security definer function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Create wallets table
CREATE TABLE IF NOT EXISTS public.wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  coin_symbol TEXT NOT NULL CHECK (coin_symbol IN ('BTC', 'ETH', 'USDT', 'BNB')),
  balance DECIMAL(20, 8) DEFAULT 0 NOT NULL CHECK (balance >= 0),
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, coin_symbol)
);

-- Create transactions table
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('deposit', 'withdrawal', 'trade', 'p2p', 'investment', 'gift_card')),
  coin_symbol TEXT NOT NULL,
  amount DECIMAL(20, 8) NOT NULL,
  fee DECIMAL(20, 8) DEFAULT 0,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'failed', 'cancelled')),
  txn_hash TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create payment_methods table
CREATE TABLE IF NOT EXISTS public.payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  icon_url TEXT,
  countries TEXT[],
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create p2p_offers table
CREATE TABLE IF NOT EXISTS public.p2p_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  offer_type TEXT NOT NULL CHECK (offer_type IN ('buy', 'sell')),
  coin_symbol TEXT NOT NULL,
  price_per_coin DECIMAL(20, 8) NOT NULL,
  min_amount DECIMAL(20, 8) NOT NULL,
  max_amount DECIMAL(20, 8) NOT NULL,
  payment_method_id UUID REFERENCES public.payment_methods(id),
  terms TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'completed')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create p2p_trades table
CREATE TABLE IF NOT EXISTS public.p2p_trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id UUID REFERENCES public.p2p_offers(id) ON DELETE CASCADE NOT NULL,
  buyer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  seller_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(20, 8) NOT NULL,
  total_price DECIMAL(20, 8) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'confirmed', 'disputed', 'completed', 'cancelled')),
  payment_address TEXT,
  payment_confirmed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create investment_pools table
CREATE TABLE IF NOT EXISTS public.investment_pools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  min_investment DECIMAL(20, 8) NOT NULL,
  max_investment DECIMAL(20, 8),
  roi_percentage DECIMAL(5, 2) NOT NULL,
  duration_days INTEGER NOT NULL,
  risk_level TEXT CHECK (risk_level IN ('low', 'medium', 'high')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'closed')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create user_investments table
CREATE TABLE IF NOT EXISTS public.user_investments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  pool_id UUID REFERENCES public.investment_pools(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(20, 8) NOT NULL,
  expected_return DECIMAL(20, 8) NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  maturity_date TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create gift_cards table
CREATE TABLE IF NOT EXISTS public.gift_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  rate_percentage DECIMAL(5, 2) NOT NULL,
  countries TEXT[],
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create gift_card_sales table
CREATE TABLE IF NOT EXISTS public.gift_card_sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  gift_card_id UUID REFERENCES public.gift_cards(id) ON DELETE CASCADE NOT NULL,
  card_value DECIMAL(20, 8) NOT NULL,
  payout_amount DECIMAL(20, 8) NOT NULL,
  card_code TEXT,
  serial TEXT,
  redeem_code TEXT,
  card_image_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'paid')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create kyc_forms table
CREATE TABLE IF NOT EXISTS public.kyc_forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  fields JSONB NOT NULL,
  telegram_bot_token TEXT,
  telegram_chat_id TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create kyc_submissions table
CREATE TABLE IF NOT EXISTS public.kyc_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  form_id UUID REFERENCES public.kyc_forms(id) ON DELETE CASCADE NOT NULL,
  submission_data JSONB NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes TEXT,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create deposit_addresses table
CREATE TABLE IF NOT EXISTS public.deposit_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coin_symbol TEXT NOT NULL UNIQUE,
  address TEXT NOT NULL,
  qr_code_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- MIGRATION 2: Platform Settings, Bonuses, and Withdrawal Requirements
-- ============================================================================

-- Create platform settings table
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value jsonb NOT NULL,
  updated_at timestamp with time zone DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

-- Create bonuses table
CREATE TABLE IF NOT EXISTS public.bonuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  bonus_type text NOT NULL, -- 'deposit', 'referral', 'trading', 'signup'
  amount numeric NOT NULL,
  requirements jsonb, -- {"min_deposit": 100, "min_trades": 5}
  is_active boolean DEFAULT true,
  valid_from timestamp with time zone DEFAULT now(),
  valid_until timestamp with time zone,
  created_at timestamp with time zone DEFAULT now()
);

-- Create user bonuses table
CREATE TABLE IF NOT EXISTS public.user_bonuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bonus_id uuid NOT NULL REFERENCES public.bonuses(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  status text DEFAULT 'pending', -- 'pending', 'credited', 'expired'
  credited_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now()
);

-- Create withdrawal requirements table
CREATE TABLE IF NOT EXISTS public.withdrawal_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  min_balance numeric DEFAULT 0,
  min_kyc_level text DEFAULT 'pending', -- 'pending', 'approved', 'verified'
  requires_2fa boolean DEFAULT false,
  daily_limit numeric,
  fee_percentage numeric DEFAULT 0,
  requirements jsonb, -- additional custom requirements
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now()
);

-- ============================================================================
-- MIGRATION 3: Coins and Withdrawal Requests
-- ============================================================================

-- Create coins table for admin to manage BTC, ETH, SOL prices
CREATE TABLE IF NOT EXISTS public.coins (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  symbol TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  buying_price NUMERIC NOT NULL DEFAULT 0,
  selling_percentage NUMERIC NOT NULL DEFAULT 0,
  icon_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create withdrawal requests table
CREATE TABLE IF NOT EXISTS public.withdrawal_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  coin_symbol TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  receiving_address TEXT NOT NULL,
  network TEXT,
  status TEXT DEFAULT 'pending',
  admin_notes TEXT,
  processed_by UUID,
  processed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================================
-- ADD COLUMNS TO EXISTING TABLES
-- ============================================================================

-- Add bonus countdown reset timestamp to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS bonus_countdown_reset_at timestamp with time zone;

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.p2p_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.p2p_trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investment_pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_investments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gift_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gift_card_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposit_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bonuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_bonuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

-- Drop existing policies if they exist (for idempotency)
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Anyone can view active offers" ON public.p2p_offers;
DROP POLICY IF EXISTS "Admins can view all offers" ON public.p2p_offers;
DROP POLICY IF EXISTS "Admins can manage all offers" ON public.p2p_offers;

-- RLS Policies for profiles
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- RLS Policies for user_roles
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for wallets
CREATE POLICY "Users can view own wallets" ON public.wallets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own wallets" ON public.wallets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all wallets" ON public.wallets FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update all wallets" ON public.wallets FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for transactions
CREATE POLICY "Users can view own transactions" ON public.transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own transactions" ON public.transactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all transactions" ON public.transactions FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update transactions" ON public.transactions FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for payment_methods
CREATE POLICY "Anyone can view active payment methods" ON public.payment_methods FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage payment methods" ON public.payment_methods FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for p2p_offers
CREATE POLICY "Anyone can view active offers" ON public.p2p_offers FOR SELECT USING (status = 'active' OR status IS NULL);
CREATE POLICY "Users can create own offers" ON public.p2p_offers FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Users can update own offers" ON public.p2p_offers FOR UPDATE USING (auth.uid() = created_by);
CREATE POLICY "Admins can view all offers" ON public.p2p_offers FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage all offers" ON public.p2p_offers FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for p2p_trades
CREATE POLICY "Users can view own trades" ON public.p2p_trades FOR SELECT USING (auth.uid() = buyer_id OR auth.uid() = seller_id);
CREATE POLICY "Users can create trades" ON public.p2p_trades FOR INSERT WITH CHECK (auth.uid() = buyer_id OR auth.uid() = seller_id);
CREATE POLICY "Users can update own trades" ON public.p2p_trades FOR UPDATE USING (auth.uid() = buyer_id OR auth.uid() = seller_id);
CREATE POLICY "Admins can manage all trades" ON public.p2p_trades FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for investment_pools
CREATE POLICY "Anyone can view active pools" ON public.investment_pools FOR SELECT USING (status = 'active');
CREATE POLICY "Admins can manage pools" ON public.investment_pools FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for user_investments
CREATE POLICY "Users can view own investments" ON public.user_investments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own investments" ON public.user_investments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all investments" ON public.user_investments FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for gift_cards
CREATE POLICY "Anyone can view active gift cards" ON public.gift_cards FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage gift cards" ON public.gift_cards FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for gift_card_sales
CREATE POLICY "Users can view own sales" ON public.gift_card_sales FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own sales" ON public.gift_card_sales FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can manage all sales" ON public.gift_card_sales FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for kyc_forms
CREATE POLICY "Anyone can view active KYC forms" ON public.kyc_forms FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage KYC forms" ON public.kyc_forms FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for kyc_submissions
CREATE POLICY "Users can view own submissions" ON public.kyc_submissions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own submissions" ON public.kyc_submissions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can manage all submissions" ON public.kyc_submissions FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for deposit_addresses
CREATE POLICY "Anyone can view active deposit addresses" ON public.deposit_addresses FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage deposit addresses" ON public.deposit_addresses FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for platform_settings
CREATE POLICY "Admins can manage settings" ON public.platform_settings FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Anyone can view settings" ON public.platform_settings FOR SELECT USING (true);

-- RLS Policies for bonuses
CREATE POLICY "Admins can manage bonuses" ON public.bonuses FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Anyone can view active bonuses" ON public.bonuses FOR SELECT USING (is_active = true);

-- RLS Policies for user_bonuses
CREATE POLICY "Admins can manage all user bonuses" ON public.user_bonuses FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can view own bonuses" ON public.user_bonuses FOR SELECT USING (auth.uid() = user_id);

-- RLS Policies for withdrawal_requirements
CREATE POLICY "Admins can manage withdrawal requirements" ON public.withdrawal_requirements FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Anyone can view active requirements" ON public.withdrawal_requirements FOR SELECT USING (is_active = true);

-- RLS Policies for coins
CREATE POLICY "Anyone can view active coins" ON public.coins FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage coins" ON public.coins FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for withdrawal_requests
CREATE POLICY "Users can create own withdrawal requests" ON public.withdrawal_requests FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own withdrawal requests" ON public.withdrawal_requests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all withdrawal requests" ON public.withdrawal_requests FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update withdrawal requests" ON public.withdrawal_requests FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- ============================================================================
-- FUNCTIONS AND TRIGGERS
-- ============================================================================

-- Create trigger function for updating timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Add triggers for updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_wallets_updated_at ON public.wallets;
CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON public.wallets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_coins_updated_at ON public.coins;
CREATE TRIGGER update_coins_updated_at BEFORE UPDATE ON public.coins
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Create profile
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'));
  
  -- Assign default user role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  -- Create default wallets for main coins
  INSERT INTO public.wallets (user_id, coin_symbol, balance)
  VALUES 
    (NEW.id, 'BTC', 0),
    (NEW.id, 'ETH', 0),
    (NEW.id, 'USDT', 0);
  
  RETURN NEW;
END;
$$;

-- Trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to initialize bonus countdown
CREATE OR REPLACE FUNCTION public.initialize_bonus_countdown()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- If countdown_reset_at is NULL or has passed, set it to 5 days from now
  IF NEW.bonus_countdown_reset_at IS NULL OR NEW.bonus_countdown_reset_at < NOW() THEN
    NEW.bonus_countdown_reset_at := NOW() + INTERVAL '5 days';
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger to auto-initialize countdown on profile insert/update
DROP TRIGGER IF EXISTS trigger_initialize_bonus_countdown ON public.profiles;
CREATE TRIGGER trigger_initialize_bonus_countdown
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.initialize_bonus_countdown();

-- ============================================================================
-- DEFAULT DATA
-- ============================================================================

-- Insert default platform settings
INSERT INTO public.platform_settings (key, value) VALUES
  ('site_title', '"Misafa Exchange"'::jsonb),
  ('site_description', '"Premier Cryptocurrency Exchange Platform"'::jsonb),
  ('footer_info', '{"company": "Misafa Exchange Ltd.", "year": "2025", "email": "support@misafa.com"}'::jsonb),
  ('social_media', '{"twitter": "", "facebook": "", "telegram": "", "instagram": ""}'::jsonb),
  ('contact_info', '{"email": "support@misafa.com", "phone": "", "address": ""}'::jsonb),
  ('exchange_name', '"Misafa Exchange"'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- Insert default withdrawal requirements
INSERT INTO public.withdrawal_requirements (min_balance, min_kyc_level, requires_2fa, fee_percentage, is_active)
VALUES (0.001, 'approved', false, 0.5, true)
ON CONFLICT DO NOTHING;

-- Insert default coins
INSERT INTO public.coins (symbol, name, buying_price, selling_percentage) VALUES
  ('BTC', 'Bitcoin', 0, 0),
  ('ETH', 'Ethereum', 0, 0),
  ('SOL', 'Solana', 0, 0),
  ('USDT', 'Tether', 0, 0)
ON CONFLICT (symbol) DO NOTHING;

-- Insert default payment methods
INSERT INTO public.payment_methods (name, code, is_active)
SELECT 'Bank Transfer', 'BANK_TRANSFER', true
WHERE NOT EXISTS (SELECT 1 FROM public.payment_methods WHERE code = 'BANK_TRANSFER');

INSERT INTO public.payment_methods (name, code, is_active)
SELECT 'USDT', 'USDT', true
WHERE NOT EXISTS (SELECT 1 FROM public.payment_methods WHERE code = 'USDT');

INSERT INTO public.payment_methods (name, code, is_active)
SELECT 'Mobile Money', 'MOBILE_MONEY', true
WHERE NOT EXISTS (SELECT 1 FROM public.payment_methods WHERE code = 'MOBILE_MONEY');

INSERT INTO public.payment_methods (name, code, is_active)
SELECT 'PayPal', 'PAYPAL', true
WHERE NOT EXISTS (SELECT 1 FROM public.payment_methods WHERE code = 'PAYPAL');

INSERT INTO public.payment_methods (name, code, is_active)
SELECT 'Credit Card', 'CREDIT_CARD', true
WHERE NOT EXISTS (SELECT 1 FROM public.payment_methods WHERE code = 'CREDIT_CARD');

-- Ensure existing p2p_offers have status set to 'active' if NULL
UPDATE public.p2p_offers 
SET status = 'active' 
WHERE status IS NULL;

-- Initialize countdown for existing users who don't have one
UPDATE public.profiles
SET bonus_countdown_reset_at = NOW() + INTERVAL '5 days'
WHERE bonus_countdown_reset_at IS NULL;

-- ============================================================================
-- MIGRATION COMPLETE!
-- ============================================================================
-- Your database is now fully set up with all tables, functions, triggers,
-- and default data. You can now start using the application!
-- ============================================================================

