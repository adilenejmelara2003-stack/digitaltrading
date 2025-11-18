-- Add telegram fields to kyc_forms so admins can configure notifications per form
ALTER TABLE public.kyc_forms
  ADD COLUMN telegram_bot_token TEXT,
  ADD COLUMN telegram_chat_id TEXT;

-- Note: Consider adding RLS adjustments so bot token is not exposed to non-admin users.
-- For production, prefer storing bot tokens in a secure admin-only table and using an Edge Function
-- or server-side webhook to send messages so tokens are never sent to the client.
