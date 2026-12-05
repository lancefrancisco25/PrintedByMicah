import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import {
  OrdersClient,
  type HydratedOrder,
  type HydratedOrderItem,
  type PublicPaymentQrCode,
} from '@/components/OrdersClient';
import { getAuthenticatedCustomer } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import type { OrderStatus } from '@/types/database';

export const metadata: Metadata = {
  title: 'My Orders & Tracking',
  description:
    'Track your PrintedByMicah order status, submit GCash/Bank payment references, and copy courier tracking.',
};

async function loadCustomerOrders(
  customerId: number
): Promise<HydratedOrder[]> {
  const supabase = await createClient();

  const { data: orders } = await supabase
    .from('orders')
    .select(
      'order_id, order_number, order_status, discount_amount, total_amount, payment_due_at, created_at'
    )
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });

  if (!orders || orders.length === 0) return [];

  const orderIds = orders.map((o) => o.order_id);

  const [{ data: orderItems }, { data: shipments }, { data: payments }] =
    await Promise.all([
      supabase
        .from('order_items')
        .select(
          'order_item_id, order_id, material_id, front_design_id, back_design_id, quantity, unit_price, back_design_fee, subtotal'
        )
        .in('order_id', orderIds),
      supabase
        .from('shipments')
        .select(
          'shipment_id, order_id, recipient_name, recipient_phone, shipping_address, map_pin_or_notes, courier, tracking_code, tracking_url, shipping_fee, shipped_at'
        )
        .in('order_id', orderIds),
      supabase
        .from('payments')
        .select(
          'payment_id, order_id, payment_method, amount_paid, reference_number, receipt_image_url, payment_status, paid_at'
        )
        .in('order_id', orderIds),
    ]);

  const materialIds = [
    ...new Set((orderItems ?? []).map((oi) => oi.material_id)),
  ];
  const designIds = [
    ...new Set(
      (orderItems ?? []).flatMap((oi) =>
        oi.back_design_id
          ? [oi.front_design_id, oi.back_design_id]
          : [oi.front_design_id]
      )
    ),
  ];

  const [{ data: materials }, { data: designs }] = await Promise.all([
    materialIds.length > 0
      ? supabase
          .from('materials')
          .select('material_id, merch_type_id, size, color')
          .in('material_id', materialIds)
      : Promise.resolve({ data: [] }),
    designIds.length > 0
      ? supabase
          .from('designs')
          .select('design_id, design_code, design_name')
          .in('design_id', designIds)
      : Promise.resolve({ data: [] }),
  ]);

  const merchTypeIds = [
    ...new Set((materials ?? []).map((m) => m.merch_type_id)),
  ];
  const { data: merchTypes } =
    merchTypeIds.length > 0
      ? await supabase
          .from('merch_types')
          .select('merch_type_id, merch_name, requires_size_color')
          .in('merch_type_id', merchTypeIds)
      : { data: [] };

  const matMap = new Map((materials ?? []).map((m) => [m.material_id, m]));
  const merchMap = new Map(
    (merchTypes ?? []).map((m) => [m.merch_type_id, m])
  );
  const designMap = new Map((designs ?? []).map((d) => [d.design_id, d]));

  const shipmentByOrder = new Map(
    (shipments ?? []).map((s) => [s.order_id, s])
  );
  const paymentsByOrder = new Map<number, NonNullable<typeof payments>>();
  for (const p of payments ?? []) {
    const list = paymentsByOrder.get(p.order_id) ?? [];
    list.push(p);
    paymentsByOrder.set(p.order_id, list);
  }

  const itemsByOrder = new Map<number, HydratedOrderItem[]>();
  for (const oi of orderItems ?? []) {
    const mat = matMap.get(oi.material_id);
    const merch = mat ? merchMap.get(mat.merch_type_id) : undefined;
    const front = designMap.get(oi.front_design_id);
    const back = oi.back_design_id
      ? designMap.get(oi.back_design_id)
      : undefined;

    const list = itemsByOrder.get(oi.order_id) ?? [];
    list.push({
      order_item_id: oi.order_item_id,
      quantity: oi.quantity,
      unit_price: Number(oi.unit_price),
      back_design_fee: Number(oi.back_design_fee),
      subtotal: Number(oi.subtotal),
      merch_name: merch?.merch_name ?? 'Custom Merch',
      size: mat?.size ?? 'STD',
      color: mat?.color ?? 'NONE',
      requires_size_color: merch?.requires_size_color ?? false,
      front_design_code: front?.design_code ?? `#${oi.front_design_id}`,
      front_design_name: front?.design_name ?? 'Custom Design',
      back_design_code: back ? back.design_code : null,
    });
    itemsByOrder.set(oi.order_id, list);
  }

  return orders.map((o) => ({
    order_id: o.order_id,
    order_number: o.order_number,
    order_status: o.order_status as OrderStatus,
    discount_amount: Number(o.discount_amount),
    total_amount: Number(o.total_amount),
    payment_due_at: o.payment_due_at,
    created_at: o.created_at,
    items: itemsByOrder.get(o.order_id) ?? [],
    shipment: shipmentByOrder.get(o.order_id) ?? null,
    payments: paymentsByOrder.get(o.order_id) ?? [],
  }));
}

async function loadActivePaymentQrs(): Promise<PublicPaymentQrCode[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('payment_qr_codes')
    .select('qr_id, label, payment_method, qr_image_url')
    .eq('is_active', true)
    .order('qr_id', { ascending: false });
  return data ?? [];
}

async function OrdersContent({
  searchParams,
}: {
  searchParams: Promise<{ placed?: string; notice?: string }>;
}) {
  await connection();
  const [{ user, customer }, resolvedSearch] = await Promise.all([
    getAuthenticatedCustomer(),
    searchParams,
  ]);

  if (!user || !customer) {
    return redirect('/login?next=/orders');
  }

  const [orders, paymentQrCodes] = await Promise.all([
    loadCustomerOrders(customer.customer_id),
    loadActivePaymentQrs(),
  ]);

  return (
    <OrdersClient
      customer={customer}
      initialOrders={orders}
      paymentQrCodes={paymentQrCodes}
      placedOrderNumber={resolvedSearch.placed ?? null}
      notice={resolvedSearch.notice ?? null}
    />
  );
}

export default function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ placed?: string; notice?: string }>;
}) {
  return (
    <section className="container-md page-section">
      <Suspense
        fallback={<div className="loading-box">Loading your orders...</div>}
      >
        <OrdersContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
