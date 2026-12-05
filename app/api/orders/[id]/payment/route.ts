import { NextResponse } from 'next/server';
import { getAuthenticatedCustomer } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { paymentSubmissionSchema } from '@/lib/validation';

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

  try {
    const body = await request.json();
    const parsed = paymentSubmissionSchema.safeParse({
      payment_method: body?.payment_method,
      amount_paid: Number(body?.amount_paid),
      reference_number: body?.reference_number,
      receipt_image_url: body?.receipt_image_url,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? 'Invalid payment submission.',
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data: order } = await supabase
      .from('orders')
      .select('order_id, customer_id, order_status, total_amount')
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
          error: `Payments can only be submitted when order status is "Pending Payment" (currently "${order.order_status}").`,
        },
        { status: 409 }
      );
    }

    const { data: payment, error: insertError } = await supabase
      .from('payments')
      .insert({
        order_id: orderId,
        payment_method: parsed.data.payment_method,
        amount_paid: parsed.data.amount_paid,
        reference_number: parsed.data.reference_number,
        receipt_image_url: parsed.data.receipt_image_url,
        payment_status: 'Pending',
        paid_at: new Date().toISOString(),
      })
      .select(
        'payment_id, order_id, payment_method, amount_paid, reference_number, receipt_image_url, payment_status, paid_at'
      )
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        return NextResponse.json(
          {
            ok: false,
            error:
              'This reference number has already been submitted. Please double-check your payment receipt.',
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { ok: false, error: insertError.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, payment }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to submit payment details.' },
      { status: 400 }
    );
  }
}
