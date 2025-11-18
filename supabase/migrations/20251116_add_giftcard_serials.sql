-- Add serial and redeem_code columns to gift_card_sales
ALTER TABLE public.gift_card_sales
  ADD COLUMN
IF NOT EXISTS serial TEXT;

ALTER TABLE public.gift_card_sales
  ADD COLUMN
IF NOT EXISTS redeem_code TEXT;
