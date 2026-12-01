-- ============================================================================
-- PrintedByMicah Phase 5 Admin Access Migration
-- Grants admin privileges strictly to printedbymicahdev@gmail.com
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.customers
    WHERE auth_user_id = auth.uid()
      AND (
        role = 'admin'
        OR LOWER(email) = 'printedbymicahdev@gmail.com'
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_google_id TEXT;
  v_role      VARCHAR(20);
BEGIN
  v_full_name := COALESCE(
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'name',
    split_part(COALESCE(NEW.email, 'customer'), '@', 1)
  );
  v_google_id := NEW.raw_user_meta_data ->> 'sub';
  v_role := CASE
    WHEN LOWER(COALESCE(NEW.email, '')) = 'printedbymicahdev@gmail.com'
      THEN 'admin'
    ELSE 'customer'
  END;

  INSERT INTO public.customers (auth_user_id, google_id, role, full_name, email)
  VALUES (
    NEW.id,
    v_google_id,
    v_role,
    LEFT(v_full_name, 100),
    COALESCE(NEW.email, NEW.id::TEXT || '@placeholder.local')
  )
  ON CONFLICT (auth_user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Promote existing account if printedbymicahdev@gmail.com already signed in
UPDATE public.customers
SET role = 'admin'
WHERE LOWER(email) = 'printedbymicahdev@gmail.com'
  AND role <> 'admin';
