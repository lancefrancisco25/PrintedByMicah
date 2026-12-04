-- ============================================================================
-- PrintedByMicah Phase 4 SQL Update
-- Run in Supabase SQL Editor to enforce customer self-cancel ONLY while
-- order_status is 'Awaiting Shipping Fee' or 'Pending Payment'.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id INT)
RETURNS TABLE (
  order_id     INT,
  order_status VARCHAR(30)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order         RECORD;
  v_caller_cust   INT;
  v_is_admin      BOOLEAN;
  v_item          RECORD;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_is_admin := public.is_admin();
  v_caller_cust := public.current_customer_id();

  SELECT o.order_id, o.customer_id, o.order_status
  INTO v_order
  FROM public.orders o
  WHERE o.order_id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order % not found', p_order_id;
  END IF;

  IF NOT v_is_admin AND v_order.customer_id IS DISTINCT FROM v_caller_cust THEN
    RAISE EXCEPTION 'Not authorized to cancel this order';
  END IF;

  IF v_is_admin THEN
    IF v_order.order_status NOT IN ('Awaiting Shipping Fee', 'Pending Payment', 'Queued') THEN
      RAISE EXCEPTION 'Order % cannot be cancelled in status "%"', p_order_id, v_order.order_status;
    END IF;
  ELSE
    IF v_order.order_status NOT IN ('Awaiting Shipping Fee', 'Pending Payment') THEN
      RAISE EXCEPTION 'Customers can only cancel orders while Awaiting Shipping Fee or Pending Payment (current status: "%")', v_order.order_status;
    END IF;
  END IF;

  -- Restore materials.stock in deterministic material_id order
  FOR v_item IN
    SELECT oi.material_id, SUM(oi.quantity)::INT AS restore_qty
    FROM public.order_items oi
    WHERE oi.order_id = p_order_id
    GROUP BY oi.material_id
    ORDER BY oi.material_id
  LOOP
    PERFORM 1
    FROM public.materials m
    WHERE m.material_id = v_item.material_id
    FOR UPDATE;

    UPDATE public.materials m
    SET stock = m.stock + v_item.restore_qty
    WHERE m.material_id = v_item.material_id;
  END LOOP;

  UPDATE public.orders o
  SET order_status = 'Cancelled'
  WHERE o.order_id = p_order_id;

  RETURN QUERY
  SELECT p_order_id, 'Cancelled'::VARCHAR(30);
END;
$$;
