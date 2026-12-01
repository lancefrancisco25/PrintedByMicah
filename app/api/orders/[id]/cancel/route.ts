import { NextResponse } from 'next/server';
import { getAuthenticatedCustomer } from '@/lib/auth';
import { sendCustomerOrderEmail } from '@/lib/email';
import { createClient } from '@/lib/supabase/server';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, customer } = await getAuthenticatedCustomer();
  if (!user || !customer) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required.' },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json(
      { ok: false, error: 'Invalid order ID.' },
      { status: 400 }
    );
  }

  const supabase = await createClient();

  const { data: order } = await supabase
    .from('orders')
    .select('order_id, order_number, customer_id, order_status, total_amount')
    .eq('order_id', orderId)
    .eq('customer_id', customer.customer_id)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { ok: false, error: 'Order not found.' },
      { status: 404 }
    );
  }

  if (
    order.order_status !== 'Awaiting Shipping Fee' &&
    order.order_status !== 'Pending Payment'
  ) {
    return NextResponse.json(
      {
        ok: false,
        error: `Orders can only be cancelled while Awaiting Shipping Fee or Pending Payment (current status: "${order.order_status}").`,
      },
      { status: 409 }
    );
  }

  const { data, error } = await supabase.rpc('cancel_order', {
    p_order_id: orderId,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 400 }
    );
  }

  const resultRow = Array.isArray(data) ? data[0] : data;

  const emailResult = await sendCustomerOrderEmail({
    toEmail: customer.email,
    customerName: customer.full_name,
    orderNumber: order.order_number,
    event: 'cancelled',
    totalAmount: Number(order.total_amount ?? 0),
  });

  return NextResponse.json({
    ok: true,
    order_id: resultRow?.order_id ?? orderId,
    order_status: resultRow?.order_status ?? 'Cancelled',
    emailSent: emailResult.sent,
  });
}
