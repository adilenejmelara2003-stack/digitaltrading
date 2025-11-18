-- Add exchange_name setting if it doesn't exist
INSERT INTO public.platform_settings (key, value)
SELECT 'exchange_name', '"Misafa Exchange"'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM public.platform_settings WHERE key = 'exchange_name'
);

