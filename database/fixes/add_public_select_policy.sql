-- =========================================================================
-- Enable Public Read Access for Business Audit Reports
-- Allow unauthenticated clients to read specific business health data via UUID.
-- =========================================================================

-- Drop existing policy if it exists to prevent conflict
DROP POLICY IF EXISTS select_public_audit_report ON public.map_discovered_businesses;

-- Create public select policy allowing anyone with the UUID to retrieve the business record
CREATE POLICY select_public_audit_report ON public.map_discovered_businesses
  FOR SELECT
  TO public
  USING (true);

-- Ensure public access is granted on the table
GRANT SELECT ON public.map_discovered_businesses TO anon;
GRANT SELECT ON public.map_discovered_businesses TO authenticated;




