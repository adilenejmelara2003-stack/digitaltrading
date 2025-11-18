-- Fix RLS policy for p2p_offers to handle NULL status and ensure admins can see all offers
-- Drop existing policies
DROP POLICY IF EXISTS "Anyone can view active offers" ON public.p2p_offers;
DROP POLICY IF EXISTS "Admins can manage all offers" ON public.p2p_offers;

-- Recreate with better handling
-- Allow anyone to view active offers (including NULL status which defaults to active)
CREATE POLICY "Anyone can view active offers" 
ON public.p2p_offers 
FOR SELECT 
USING (status = 'active' OR status IS NULL);

-- Allow admins to view ALL offers (any status)
CREATE POLICY "Admins can view all offers" 
ON public.p2p_offers 
FOR SELECT 
USING (public.has_role(auth.uid(), 'admin'));

-- Allow admins to manage all offers (insert, update, delete)
CREATE POLICY "Admins can manage all offers" 
ON public.p2p_offers 
FOR ALL 
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Ensure existing offers have status set to 'active' if NULL
UPDATE public.p2p_offers 
SET status = 'active' 
WHERE status IS NULL;

