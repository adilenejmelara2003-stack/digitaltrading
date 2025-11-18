-- Insert default payment methods if they don't exist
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

