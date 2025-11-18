-- Add payment_address and cancelled_at to p2p_trades
ALTER TABLE public.p2p_trades
  ADD COLUMN IF NOT EXISTS payment_address TEXT,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;

-- No additional RLS changes required: existing policies allow users/admins to update rows; ensure your DB migration system runs this on the target database.
