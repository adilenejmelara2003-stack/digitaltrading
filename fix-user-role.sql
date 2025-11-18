-- Corrected SQL to make user an admin
-- Replace the user_id below with your actual user ID if different

INSERT INTO public.user_roles (user_id, role)
VALUES ('c523f6ac-c47e-442e-8db3-6b5c6554b190', 'admin')
ON CONFLICT (user_id, role) 
DO UPDATE SET role = 'admin';

