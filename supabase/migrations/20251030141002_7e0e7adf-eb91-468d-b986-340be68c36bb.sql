-- Create platform settings table
CREATE TABLE public.platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value jsonb NOT NULL,
  updated_at timestamp with time zone DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

-- Create bonuses table
CREATE TABLE public.bonuses (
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
CREATE TABLE public.user_bonuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bonus_id uuid NOT NULL REFERENCES public.bonuses(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  status text DEFAULT 'pending', -- 'pending', 'credited', 'expired'
  credited_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now()
);

-- Create withdrawal requirements table
CREATE TABLE public.withdrawal_requirements (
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

-- Enable RLS
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bonuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_bonuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requirements ENABLE ROW LEVEL SECURITY;

-- RLS Policies for platform_settings
CREATE POLICY "Admins can manage settings" ON public.platform_settings
  FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone can view settings" ON public.platform_settings
  FOR SELECT USING (true);

-- RLS Policies for bonuses
CREATE POLICY "Admins can manage bonuses" ON public.bonuses
  FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone can view active bonuses" ON public.bonuses
  FOR SELECT USING (is_active = true);

-- RLS Policies for user_bonuses
CREATE POLICY "Admins can manage all user bonuses" ON public.user_bonuses
  FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own bonuses" ON public.user_bonuses
  FOR SELECT USING (auth.uid() = user_id);

-- RLS Policies for withdrawal_requirements
CREATE POLICY "Admins can manage withdrawal requirements" ON public.withdrawal_requirements
  FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone can view active requirements" ON public.withdrawal_requirements
  FOR SELECT USING (is_active = true);

-- Insert default platform settings
INSERT INTO public.platform_settings (key, value) VALUES
  ('site_title', '"Misafa Exchange"'::jsonb),
  ('site_description', '"Premier Cryptocurrency Exchange Platform"'::jsonb),
  ('footer_info', '{"company": "Misafa Exchange Ltd.", "year": "2025", "email": "support@misafa.com"}'::jsonb),
  ('social_media', '{"twitter": "", "facebook": "", "telegram": "", "instagram": ""}'::jsonb),
  ('contact_info', '{"email": "support@misafa.com", "phone": "", "address": ""}'::jsonb);

-- Insert default withdrawal requirements
INSERT INTO public.withdrawal_requirements (min_balance, min_kyc_level, requires_2fa, fee_percentage, is_active)
VALUES (0.001, 'approved', false, 0.5, true);