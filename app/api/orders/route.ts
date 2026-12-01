import { NextResponse } from 'next/server';
import { getAuthenticatedCustomer } from '@/lib/auth';
import { sendCustomerOrderEmail } from '@/lib/email';
import { createClient } from '@/lib/supabase/server';
import { checkoutSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const { user, customer } = await getAuthenticatedCustomer();
  if (!user || !customer) {
    return NextResponse.json(
      { ok: false, error: 'Please sign in to place an order.' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? 'Please check your checkout fields.',
        },
        { status: 400 }
      );
    }

    const {
      recipient_name,
      recipient_phone,
      shipping_address,
      courier,
      map_pin_or_notes,
    } = parsed.data;

    const supabase = await createClient();

    const { data, error } = await supabase.rpc('checkout_cart', {
      p_recipient_name: recipient_name,
      p_recipient_phone: recipient_phone,
      p_shipping_address: shipping_address,
      p_courier: courier,
      p_map_pin_or_notes: map_pin_or_notes,
    });

    if (error) {
      const msg = error.message || 'Checkout failed.';
      const isConflict =
        msg.includes('Insufficient stock') ||
        msg.includes('unavailable') ||
        msg.includes('Cart is empty');
      return NextResponse.json(
        { ok: false, error: msg },
        { status: isConflict ? 409 : 400 }
      );
    }

    const resultRow = Array.isArray(data) ? data[0] : data;

    // Optionally save delivery details to profile if requested
    if (body?.save_to_profile === true) {
      await supabase
        .from('customers')
        .update({
          phone_number: recipient_phone,
          default_address: shipping_address,
        })
        .eq('auth_user_id', user.id);
    }

    const emailResult = resultRow?.order_number
      ? await sendCustomerOrderEmail({
          toEmail: customer.email,
          customerName: customer.full_name,
          orderNumber: resultRow.order_number,
          event: 'order_placed',
          totalAmount: Number(resultRow.total_amount ?? 0),
          courier,
        })
      : { sent: false };

    return NextResponse.json(
      {
        ok: true,
        order_id: resultRow?.order_id,
        order_number: resultRow?.order_number,
        total_amount: resultRow?.total_amount,
        emailSent: emailResult.sent,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to process checkout.' },
      { status: 400 }
    );
  }
}
