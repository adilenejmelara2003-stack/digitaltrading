-- Create coins table for admin to manage BTC, ETH, SOL prices
CREATE TABLE public.coins (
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
CREATE TABLE public.withdrawal_requests (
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

-- Enable RLS
ALTER TABLE public.coins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;

-- Coins policies
CREATE POLICY "Anyone can view active coins"
  ON public.coins FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage coins"
  ON public.coins FOR ALL
  USING (has_role(auth.uid(), 'admin'));

-- Withdrawal requests policies
CREATE POLICY "Users can create own withdrawal requests"
  ON public.withdrawal_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own withdrawal requests"
  ON public.withdrawal_requests FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all withdrawal requests"
  ON public.withdrawal_requests FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update withdrawal requests"
  ON public.withdrawal_requests FOR UPDATE
  USING (has_role(auth.uid(), 'admin'));

-- Insert default coins
INSERT INTO public.coins (symbol, name, buying_price, selling_percentage) VALUES
  ('BTC', 'Bitcoin', 0, 0),
  ('ETH', 'Ethereum', 0, 0),
  ('SOL', 'Solana', 0, 0),
  ('USDT', 'Tether', 0, 0);

-- Create trigger for updated_at
CREATE TRIGGER update_coins_updated_at
  BEFORE UPDATE ON public.coins
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();