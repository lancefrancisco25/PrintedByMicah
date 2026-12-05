import type { HydratedOrderItem } from '@/components/OrdersClient';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Database, OrderStatus } from '@/types/database';

type PaymentRow = Database['public']['Tables']['payments']['Row'];
type PaymentQrCodeRow = Database['public']['Tables']['payment_qr_codes']['Row'];
type ShipmentRow = Database['public']['Tables']['shipments']['Row'];
type CustomerRow = Database['public']['Tables']['customers']['Row'];
type MaterialRow = Database['public']['Tables']['materials']['Row'];
type MerchTypeRow = Database['public']['Tables']['merch_types']['Row'];
type CatalogueRow = Database['public']['Tables']['catalogues']['Row'];
type SelectionRow = Database['public']['Tables']['selections']['Row'];
type DesignRow = Database['public']['Tables']['designs']['Row'];
type DesignSlotRow = Database['public']['Tables']['design_slots']['Row'];

export interface AdminOrderSummary {
  order_id: number;
  order_number: string;
  order_status: OrderStatus;
  total_amount: number;
  discount_amount: number;
  payment_due_at: string | null;
  created_at: string;
  customer_name: string;
  customer_email: string;
  courier: string;
  shipping_fee: number;
  tracking_code: string | null;
  item_count: number;
  pending_payment_verifications: number;
  has_paid_payment: boolean;
}

export interface AdminOrderQueueData {
  kpis: {
    awaitingShippingFee: number;
    pendingPaymentVerification: number;
    pendingPaymentTotal: number;
    inProduction: number;
    lowStockBlanks: number;
  };
  orders: AdminOrderSummary[];
  paymentQrCodes: PaymentQrCodeRow[];
}

export interface AdminOrderDetail {
  order_id: number;
  order_number: string;
  order_status: OrderStatus;
  discount_amount: number;
  total_amount: number;
  payment_due_at: string | null;
  created_at: string;
  updated_at: string;
  customer: CustomerRow | null;
  shipment: ShipmentRow | null;
  payments: PaymentRow[];
  items: HydratedOrderItem[];
  activeQrCodes: PaymentQrCodeRow[];
}

export interface AdminMaterialWithMerch extends MaterialRow {
  merch_name: string;
  merch_code: string;
  category: string;
}

export interface AdminInventoryData {
  materials: AdminMaterialWithMerch[];
  merchTypes: MerchTypeRow[];
  catalogues: CatalogueRow[];
  selections: SelectionRow[];
  designs: DesignRow[];
  designSlots: DesignSlotRow[];
}

export async function loadAdminOrderQueueData(): Promise<AdminOrderQueueData> {
  const admin = createAdminClient();

  const [
    { data: orders },
    { data: customers },
    { data: shipments },
    { data: payments },
    { data: orderItems },
    { data: lowStockRows },
    { data: qrRows },
  ] = await Promise.all([
    admin
      .from('orders')
      .select(
        'order_id, customer_id, order_number, order_status, discount_amount, total_amount, payment_due_at, created_at'
      )
      .order('created_at', { ascending: false }),
    admin.from('customers').select('customer_id, full_name, email'),
    admin.from('shipments').select('order_id, courier, shipping_fee, tracking_code'),
    admin.from('payments').select('order_id, payment_status'),
    admin.from('order_items').select('order_id, quantity'),
    admin
      .from('materials')
      .select('material_id')
      .eq('is_active', true)
      .lte('stock', 10),
    admin
      .from('payment_qr_codes')
      .select('qr_id, label, payment_method, qr_image_url, is_active, created_at')
      .order('is_active', { ascending: false })
      .order('qr_id', { ascending: false }),
  ]);

  const customerMap = new Map(
    (customers ?? []).map((c) => [c.customer_id, c])
  );
  const shipmentMap = new Map(
    (shipments ?? []).map((s) => [s.order_id, s])
  );

  const paymentsByOrder = new Map<
    number,
    { order_id: number; payment_status: PaymentRow['payment_status'] }[]
  >();
  for (const p of payments ?? []) {
    const list = paymentsByOrder.get(p.order_id) ?? [];
    list.push(p);
    paymentsByOrder.set(p.order_id, list);
  }

  const itemCountByOrder = new Map<number, number>();
  for (const oi of orderItems ?? []) {
    itemCountByOrder.set(
      oi.order_id,
      (itemCountByOrder.get(oi.order_id) ?? 0) + oi.quantity
    );
  }

  let awaitingShippingFee = 0;
  let pendingPaymentVerification = 0;
  let pendingPaymentTotal = 0;
  let inProduction = 0;

  const summaries: AdminOrderSummary[] = (orders ?? []).map((o) => {
    const cust = customerMap.get(o.customer_id);
    const ship = shipmentMap.get(o.order_id);
    const orderPays = paymentsByOrder.get(o.order_id) ?? [];
    const pendingPays = orderPays.filter(
      (p) => p.payment_status === 'Pending'
    ).length;
    const hasPaid = orderPays.some((p) => p.payment_status === 'Paid');

    if (o.order_status === 'Awaiting Shipping Fee') awaitingShippingFee += 1;
    if (o.order_status === 'Pending Payment') {
      pendingPaymentTotal += 1;
      if (pendingPays > 0) pendingPaymentVerification += 1;
    }
    if (o.order_status === 'In Production') inProduction += 1;

    return {
      order_id: o.order_id,
      order_number: o.order_number,
      order_status: o.order_status as OrderStatus,
      total_amount: Number(o.total_amount),
      discount_amount: Number(o.discount_amount),
      payment_due_at: o.payment_due_at,
      created_at: o.created_at,
      customer_name: cust?.full_name ?? 'Customer',
      customer_email: cust?.email ?? '',
      courier: ship?.courier ?? '—',
      shipping_fee: Number(ship?.shipping_fee ?? 0),
      tracking_code: ship?.tracking_code ?? null,
      item_count: itemCountByOrder.get(o.order_id) ?? 0,
      pending_payment_verifications: pendingPays,
      has_paid_payment: hasPaid,
    };
  });

  return {
    kpis: {
      awaitingShippingFee,
      pendingPaymentVerification,
      pendingPaymentTotal,
      inProduction,
      lowStockBlanks: (lowStockRows ?? []).length,
    },
    orders: summaries,
    paymentQrCodes: qrRows ?? [],
  };
}

export async function loadAdminOrderDetail(
  orderId: number
): Promise<AdminOrderDetail | null> {
  const admin = createAdminClient();

  const { data: order } = await admin
    .from('orders')
    .select(
      'order_id, customer_id, order_number, order_status, discount_amount, total_amount, payment_due_at, created_at, updated_at'
    )
    .eq('order_id', orderId)
    .maybeSingle();

  if (!order) return null;

  const [
    { data: customer },
    { data: shipment },
    { data: payments },
    { data: orderItems },
    { data: activeQrRows },
  ] = await Promise.all([
    admin
      .from('customers')
      .select(
        'customer_id, auth_user_id, google_id, full_name, email, phone_number, default_address, role, created_at'
      )
      .eq('customer_id', order.customer_id)
      .maybeSingle(),
    admin
      .from('shipments')
      .select(
        'shipment_id, order_id, recipient_name, recipient_phone, shipping_address, map_pin_or_notes, courier, tracking_code, tracking_url, shipping_fee, shipped_at'
      )
      .eq('order_id', orderId)
      .maybeSingle(),
    admin
      .from('payments')
      .select(
        'payment_id, order_id, payment_method, amount_paid, reference_number, receipt_image_url, payment_status, paid_at'
      )
      .eq('order_id', orderId)
      .order('payment_id', { ascending: false }),
    admin
      .from('order_items')
      .select(
        'order_item_id, order_id, material_id, front_design_id, back_design_id, quantity, unit_price, back_design_fee, subtotal'
      )
      .eq('order_id', orderId)
      .order('order_item_id', { ascending: true }),
    admin
      .from('payment_qr_codes')
      .select('qr_id, label, payment_method, qr_image_url, is_active, created_at')
      .eq('is_active', true)
      .order('qr_id', { ascending: false }),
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
      ? admin
          .from('materials')
          .select('material_id, merch_type_id, size, color')
          .in('material_id', materialIds)
      : Promise.resolve({ data: [] }),
    designIds.length > 0
      ? admin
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
      ? await admin
          .from('merch_types')
          .select('merch_type_id, merch_name, requires_size_color')
          .in('merch_type_id', merchTypeIds)
      : { data: [] };

  const matMap = new Map((materials ?? []).map((m) => [m.material_id, m]));
  const merchMap = new Map(
    (merchTypes ?? []).map((m) => [m.merch_type_id, m])
  );
  const designMap = new Map((designs ?? []).map((d) => [d.design_id, d]));

  const items: HydratedOrderItem[] = (orderItems ?? []).map((oi) => {
    const mat = matMap.get(oi.material_id);
    const merch = mat ? merchMap.get(mat.merch_type_id) : undefined;
    const front = designMap.get(oi.front_design_id);
    const back = oi.back_design_id
      ? designMap.get(oi.back_design_id)
      : undefined;

    return {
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
    };
  });

  return {
    order_id: order.order_id,
    order_number: order.order_number,
    order_status: order.order_status as OrderStatus,
    discount_amount: Number(order.discount_amount),
    total_amount: Number(order.total_amount),
    payment_due_at: order.payment_due_at,
    created_at: order.created_at,
    updated_at: order.updated_at,
    customer: customer ?? null,
    shipment: shipment ?? null,
    payments: payments ?? [],
    items,
    activeQrCodes: activeQrRows ?? [],
  };
}

export async function loadAdminInventoryData(): Promise<AdminInventoryData> {
  const admin = createAdminClient();

  const [
    { data: materials },
    { data: merchTypes },
    { data: catalogues },
    { data: selections },
    { data: designs },
    { data: designSlots },
  ] = await Promise.all([
    admin
      .from('materials')
      .select(
        'material_id, merch_type_id, material_name, size, color, additional_price, stock, is_active'
      )
      .order('material_id', { ascending: true })
      .limit(500),
    admin
      .from('merch_types')
      .select(
        'merch_type_id, merch_code, merch_name, category, base_price, requires_size_color, allows_back_design, back_design_fee, is_active'
      )
      .order('merch_type_id', { ascending: true }),
    admin
      .from('catalogues')
      .select(
        'catalogue_id, catalogue_code, catalogue_name, catalogue_description, banner_image, is_active, created_at'
      )
      .order('catalogue_id', { ascending: true }),
    admin
      .from('selections')
      .select(
        'selection_id, catalogue_id, selection_code, selection_name, selection_description, display_image, is_active, created_at'
      )
      .order('selection_id', { ascending: true })
      .limit(500),
    admin
      .from('designs')
      .select(
        'design_id, catalogue_id, selection_id, slot_id, design_code, design_name, display_image, is_active, created_at'
      )
      .order('design_id', { ascending: true })
      .limit(1000),
    admin
      .from('design_slots')
      .select('slot_id, slot_name')
      .order('slot_id', { ascending: true }),
  ]);

  const merchMap = new Map<number, MerchTypeRow>(
    (merchTypes ?? []).map((m) => [m.merch_type_id, m])
  );

  const hydratedMaterials: AdminMaterialWithMerch[] = (materials ?? []).map(
    (mat) => {
      const merch = merchMap.get(mat.merch_type_id);
      return {
        ...mat,
        merch_name: merch?.merch_name ?? 'Merch',
        merch_code: merch?.merch_code ?? 'merch',
        category: merch?.category ?? 'Accessory',
      };
    }
  );

  return {
    materials: hydratedMaterials,
    merchTypes: merchTypes ?? [],
    catalogues: catalogues ?? [],
    selections: selections ?? [],
    designs: designs ?? [],
    designSlots: designSlots ?? [],
  };
}
