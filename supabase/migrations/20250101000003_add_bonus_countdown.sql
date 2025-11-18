-- Add bonus countdown reset timestamp to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS bonus_countdown_reset_at timestamp with time zone;

-- Create function to initialize countdown for new users or reset expired countdowns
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

-- Initialize countdown for existing users who don't have one
UPDATE public.profiles
SET bonus_countdown_reset_at = NOW() + INTERVAL '5 days'
WHERE bonus_countdown_reset_at IS NULL;

