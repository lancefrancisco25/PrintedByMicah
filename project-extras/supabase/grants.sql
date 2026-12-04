-- ============================================================================
-- PrintedByMicah Supabase Role Grants
-- Run in Supabase SQL Editor if PostgREST returns:
--   42501: permission denied for table catalogues
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Public catalogue & product read access
GRANT SELECT ON
  public.catalogues,
  public.selections,
  public.design_slots,
  public.designs,
  public.merch_types,
  public.materials,
  public.variations
TO anon, authenticated;

-- Public contact form submission
GRANT INSERT ON public.contact_inquiries TO anon, authenticated;

-- Authenticated customer operations (enforced by RLS)
GRANT SELECT, INSERT, UPDATE ON public.customers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT SELECT ON public.orders, public.order_items, public.shipments TO authenticated;
GRANT SELECT, INSERT ON public.payments TO authenticated;

-- Service role & sequence access
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- RPC execution grants
GRANT EXECUTE ON FUNCTION public.checkout_cart(VARCHAR, VARCHAR, TEXT, VARCHAR, VARCHAR) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_order(INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.current_customer_id() TO authenticated;
