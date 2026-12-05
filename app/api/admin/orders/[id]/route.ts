import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminUser } from '@/lib/auth';
import { sendCustomerOrderEmail, type OrderEmailEvent } from '@/lib/email';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const adminOrderPatchSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('quote_shipping'),
    shipping_fee: z
      .number({ error: 'Enter a valid shipping fee.' })
      .min(0, 'Shipping fee cannot be negative.'),
  }),
  z.object({
    action: z.literal('verify_payment'),
    payment_id: z.number().int().positive(),
    decision: z.enum(['Paid', 'Failed']),
  }),
  z.object({
    action: z.literal('advance_status'),
    next_status: z.enum(['In Production', 'Ready', 'Shipped', 'Completed']),
    tracking_code: z
      .string()
      .trim()
      .max(100)
      .nullable()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : null)),
    tracking_url: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : null)),
  }),
  z.object({
    action: z.literal('cancel_order'),
  }),
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminUser();
  if (!authResult.ok) {
    return NextResponse.json(
      { ok: false, error: authResult.error },
      { status: authResult.status }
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
    const parsed = adminOrderPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid admin action.',
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: order } = await admin
      .from('orders')
      .select('order_id, customer_id, order_number, order_status, discount_amount, total_amount')
      .eq('order_id', orderId)
      .maybeSingle();

    if (!order) {
      return NextResponse.json(
        { ok: false, error: 'Order not found.' },
        { status: 404 }
      );
    }

    const payload = parsed.data;
    const [{ data: customerRow }, { data: shipmentRow }] = await Promise.all([
      admin
        .from('customers')
        .select('email, full_name')
        .eq('customer_id', order.customer_id)
        .maybeSingle(),
      admin
        .from('shipments')
        .select('courier')
        .eq('order_id', orderId)
        .maybeSingle(),
    ]);

    const notifyCustomer = async (
      event: OrderEmailEvent,
      extra?: {
        totalAmount?: number;
        shippingFee?: number;
        paymentDueAt?: string | null;
        paymentQrCodes?: Array<{
          label: string;
          payment_method: string;
          qr_image_url: string;
        }>;
        referenceNumber?: string | null;
        trackingCode?: string | null;
        trackingUrl?: string | null;
      }
    ): Promise<boolean> => {
      if (!customerRow?.email) return false;
      const res = await sendCustomerOrderEmail({
        toEmail: customerRow.email,
        customerName: customerRow.full_name,
        orderNumber: order.order_number,
        event,
        totalAmount: extra?.totalAmount ?? Number(order.total_amount),
        shippingFee: extra?.shippingFee,
        courier: shipmentRow?.courier ?? null,
        paymentDueAt: extra?.paymentDueAt,
        paymentQrCodes: extra?.paymentQrCodes,
        referenceNumber: extra?.referenceNumber,
        trackingCode: extra?.trackingCode,
        trackingUrl: extra?.trackingUrl,
      });
      return res.sent;
    };

    // STEP 2: Quote Shipping Fee -> Pending Payment + 24h payment_due_at
    if (payload.action === 'quote_shipping') {
      if (
        order.order_status !== 'Awaiting Shipping Fee' &&
        order.order_status !== 'Pending Payment'
      ) {
        return NextResponse.json(
          {
            ok: false,
            error: `Shipping fee can only be quoted while Awaiting Shipping Fee or Pending Payment (current status: "${order.order_status}").`,
          },
          { status: 409 }
        );
      }

      const { data: items } = await admin
        .from('order_items')
        .select('subtotal')
        .eq('order_id', orderId);

      const itemsSubtotal = (items ?? []).reduce(
        (sum, row) => sum + Number(row.subtotal),
        0
      );
      const newTotal = Math.max(
        0,
        itemsSubtotal - Number(order.discount_amount) + payload.shipping_fee
      );
      const paymentDueAt = new Date(
        Date.now() + 24 * 60 * 60 * 1000
      ).toISOString();

      const { error: shipErr } = await admin
        .from('shipments')
        .update({ shipping_fee: payload.shipping_fee })
        .eq('order_id', orderId);

      if (shipErr) {
        return NextResponse.json(
          { ok: false, error: shipErr.message },
          { status: 400 }
        );
      }

      const [{ data: updatedOrder, error: orderErr }, { data: activeQrRows }] =
        await Promise.all([
          admin
            .from('orders')
            .update({
              total_amount: newTotal,
              order_status: 'Pending Payment',
              payment_due_at: paymentDueAt,
            })
            .eq('order_id', orderId)
            .select('order_id, order_number, order_status, total_amount, payment_due_at')
            .single(),
          admin
            .from('payment_qr_codes')
            .select('label, payment_method, qr_image_url')
            .eq('is_active', true)
            .order('qr_id', { ascending: false }),
        ]);

      if (orderErr) {
        return NextResponse.json(
          { ok: false, error: orderErr.message },
          { status: 400 }
        );
      }

      const emailSent = await notifyCustomer('shipping_quoted', {
        totalAmount: newTotal,
        shippingFee: payload.shipping_fee,
        paymentDueAt,
        paymentQrCodes: activeQrRows ?? [],
      });

      return NextResponse.json({ ok: true, order: updatedOrder, emailSent });
    }

    // STEP 3: Verify Cashless Payment (Paid -> Queued, or Failed)
    if (payload.action === 'verify_payment') {
      const { data: payment } = await admin
        .from('payments')
        .select('payment_id, order_id, reference_number, payment_status')
        .eq('payment_id', payload.payment_id)
        .eq('order_id', orderId)
        .maybeSingle();

      if (!payment) {
        return NextResponse.json(
          { ok: false, error: 'Payment record not found.' },
          { status: 404 }
        );
      }

      const paidAt =
        payload.decision === 'Paid' ? new Date().toISOString() : null;

      const { data: updatedPayment, error: payErr } = await admin
        .from('payments')
        .update({
          payment_status: payload.decision,
          paid_at: paidAt,
        })
        .eq('payment_id', payload.payment_id)
        .select(
          'payment_id, order_id, payment_method, amount_paid, reference_number, payment_status, paid_at'
        )
        .single();

      if (payErr) {
        return NextResponse.json(
          { ok: false, error: payErr.message },
          { status: 400 }
        );
      }

      if (
        payload.decision === 'Paid' &&
        order.order_status === 'Pending Payment'
      ) {
        await admin
          .from('orders')
          .update({ order_status: 'Queued' })
          .eq('order_id', orderId);
      }

      const emailSent = await notifyCustomer(
        payload.decision === 'Paid' ? 'payment_verified' : 'payment_failed',
        { referenceNumber: payment.reference_number }
      );

      return NextResponse.json({ ok: true, payment: updatedPayment, emailSent });
    }

    // STEP 4: Advance Production & Dispatch (plus Completed <-> Shipped)
    if (payload.action === 'advance_status') {
      const allowedTransitions: Record<string, string[]> = {
        Queued: ['In Production'],
        'In Production': ['Ready'],
        Ready: ['Shipped'],
        Shipped: ['Completed'],
        Completed: ['Shipped'],
      };

      const allowedNext = allowedTransitions[order.order_status] ?? [];
      if (!allowedNext.includes(payload.next_status)) {
        return NextResponse.json(
          {
            ok: false,
            error: `Cannot transition from "${order.order_status}" to "${payload.next_status}".`,
          },
          { status: 409 }
        );
      }

      if (payload.next_status === 'Shipped' && order.order_status !== 'Completed') {
        if (!payload.tracking_code && !payload.tracking_url) {
          return NextResponse.json(
            {
              ok: false,
              error:
                'Provide at least a Tracking Code or a Tracking URL before marking Shipped.',
            },
            { status: 400 }
          );
        }

        if (payload.tracking_url) {
          try {
            const parsedUrl = new URL(payload.tracking_url);
            if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
              throw new Error('Invalid protocol');
            }
          } catch {
            return NextResponse.json(
              {
                ok: false,
                error: 'Tracking URL must be a valid http(s) link.',
              },
              { status: 400 }
            );
          }
        }

        const { error: shipErr } = await admin
          .from('shipments')
          .update({
            tracking_code: payload.tracking_code,
            tracking_url: payload.tracking_url,
            shipped_at: new Date().toISOString(),
          })
          .eq('order_id', orderId);

        if (shipErr) {
          return NextResponse.json(
            { ok: false, error: shipErr.message },
            { status: 400 }
          );
        }
      }

      const { data: updatedOrder, error: orderErr } = await admin
        .from('orders')
        .update({ order_status: payload.next_status })
        .eq('order_id', orderId)
        .select('order_id, order_number, order_status, updated_at')
        .single();

      if (orderErr) {
        return NextResponse.json(
          { ok: false, error: orderErr.message },
          { status: 400 }
        );
      }

      const statusEventMap: Record<
        'In Production' | 'Ready' | 'Shipped' | 'Completed',
        OrderEmailEvent
      > = {
        'In Production': 'in_production',
        Ready: 'ready',
        Shipped: 'shipped',
        Completed: 'completed',
      };

      const shouldSendEmail =
        !(order.order_status === 'Completed' && payload.next_status === 'Shipped');

      const emailSent = shouldSendEmail
        ? await notifyCustomer(statusEventMap[payload.next_status], {
            trackingCode: payload.tracking_code ?? null,
            trackingUrl: payload.tracking_url ?? null,
          })
        : false;

      return NextResponse.json({ ok: true, order: updatedOrder, emailSent });
    }

    // CANCELLATION: Before 'In Production' -> atomic restock of materials.stock
    if (payload.action === 'cancel_order') {
      if (
        order.order_status !== 'Awaiting Shipping Fee' &&
        order.order_status !== 'Pending Payment' &&
        order.order_status !== 'Queued'
      ) {
        return NextResponse.json(
          {
            ok: false,
            error: `Orders cannot be cancelled once "${order.order_status}".`,
          },
          { status: 409 }
        );
      }

      // Try atomic cancel_order RPC with user's SSR session first
      const userSb = await createClient();
      const { error: rpcError } = await userSb.rpc('cancel_order', {
        p_order_id: orderId,
      });

      if (rpcError) {
        // Fallback if phase5_admin.sql hasn't been applied to DB is_admin() yet
        const { data: orderItems } = await admin
          .from('order_items')
          .select('material_id, quantity')
          .eq('order_id', orderId);

        const qtyByMat = new Map<number, number>();
        for (const item of orderItems ?? []) {
          qtyByMat.set(
            item.material_id,
            (qtyByMat.get(item.material_id) ?? 0) + item.quantity
          );
        }

        for (const [matId, restoreQty] of qtyByMat.entries()) {
          const { data: mat } = await admin
            .from('materials')
            .select('stock')
            .eq('material_id', matId)
            .single();
          if (mat) {
            await admin
              .from('materials')
              .update({ stock: mat.stock + restoreQty })
              .eq('material_id', matId);
          }
        }

        const { error: cancelErr } = await admin
          .from('orders')
          .update({ order_status: 'Cancelled' })
          .eq('order_id', orderId);

        if (cancelErr) {
          return NextResponse.json(
            { ok: false, error: cancelErr.message },
            { status: 400 }
          );
        }
      }

      const emailSent = await notifyCustomer('cancelled');

      return NextResponse.json({
        ok: true,
        order_id: orderId,
        order_status: 'Cancelled',
        emailSent,
      });
    }

    return NextResponse.json(
      { ok: false, error: 'Unsupported action.' },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to update order.' },
      { status: 400 }
    );
  }
}
