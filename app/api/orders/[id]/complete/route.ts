import { NextResponse } from 'next/server';
import { getAuthenticatedCustomer } from '@/lib/auth';
import { sendCustomerOrderEmail } from '@/lib/email';
import { createAdminClient } from '@/lib/supabase/admin';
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

  if (order.order_status !== 'Shipped') {
    return NextResponse.json(
      {
        ok: false,
        error: `Orders can only be marked Completed once Shipped (current status: "${order.order_status}").`,
      },
      { status: 409 }
    );
  }

  const admin = createAdminClient();
  const { data: updatedOrder, error } = await admin
    .from('orders')
    .update({ order_status: 'Completed' })
    .eq('order_id', orderId)
    .eq('customer_id', customer.customer_id)
    .select('order_id, order_number, order_status, updated_at')
    .single();

  if (error || !updatedOrder) {
    return NextResponse.json(
      { ok: false, error: error?.message ?? 'Could not complete order.' },
      { status: 400 }
    );
  }

  const emailResult = await sendCustomerOrderEmail({
    toEmail: customer.email,
    customerName: customer.full_name,
    orderNumber: order.order_number,
    event: 'completed',
    totalAmount: Number(order.total_amount ?? 0),
  });

  return NextResponse.json({
    ok: true,
    order_id: updatedOrder.order_id,
    order_status: updatedOrder.order_status,
    emailSent: emailResult.sent,
  });
}
