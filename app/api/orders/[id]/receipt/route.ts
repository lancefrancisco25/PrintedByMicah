import { NextResponse } from 'next/server';
import { getAuthenticatedCustomer } from '@/lib/auth';
import { uploadImageToCloudinary } from '@/lib/cloudinary-upload';
import { createClient } from '@/lib/supabase/server';

export async function POST(
  request: Request,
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
    .select('order_id, order_status')
    .eq('order_id', orderId)
    .eq('customer_id', customer.customer_id)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { ok: false, error: 'Order not found.' },
      { status: 404 }
    );
  }

  if (order.order_status !== 'Pending Payment') {
    return NextResponse.json(
      {
        ok: false,
        error: `Receipts can only be uploaded while Pending Payment (currently "${order.order_status}").`,
      },
      { status: 409 }
    );
  }

  try {
    const formData = await request.formData();
    const result = await uploadImageToCloudinary(
      formData.get('file'),
      'printedbymicah/payment-receipts',
      { allowSvg: false }
    );

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ ok: true, url: result.url });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Could not upload receipt image.' },
      { status: 400 }
    );
  }
}
