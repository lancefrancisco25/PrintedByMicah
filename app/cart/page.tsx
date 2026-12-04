import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { CartClient, type HydratedCartItem } from '@/components/CartClient';
import { getAuthenticatedCustomer } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Your Cart',
  description:
    'Review your custom PrintedByMicah merch items before delivery checkout.',
};

export async function loadCustomerCartItems(
  customerId: number
): Promise<HydratedCartItem[]> {
  const supabase = await createClient();

  const { data: rawCart } = await supabase
    .from('cart_items')
    .select(
      'cart_item_id, material_id, front_design_id, back_design_id, quantity'
    )
    .eq('customer_id', customerId)
    .order('added_at', { ascending: false });

  if (!rawCart || rawCart.length === 0) return [];

  const materialIds = [...new Set(rawCart.map((c) => c.material_id))];
  const designIds = [
    ...new Set(
      rawCart.flatMap((c) =>
        c.back_design_id
          ? [c.front_design_id, c.back_design_id]
          : [c.front_design_id]
      )
    ),
  ];

  const [{ data: materials }, { data: designs }] = await Promise.all([
    supabase
      .from('materials')
      .select(
        'material_id, merch_type_id, material_name, size, color, additional_price, stock'
      )
      .in('material_id', materialIds),
    supabase
      .from('designs')
      .select('design_id, design_code, design_name')
      .in('design_id', designIds),
  ]);

  const merchTypeIds = [
    ...new Set((materials ?? []).map((m) => m.merch_type_id)),
  ];

  const [{ data: merchTypes }, { data: variations }] = await Promise.all([
    merchTypeIds.length > 0
      ? supabase
          .from('merch_types')
          .select(
            'merch_type_id, merch_code, merch_name, requires_size_color, allows_back_design, base_price, back_design_fee'
          )
          .in('merch_type_id', merchTypeIds)
      : Promise.resolve({ data: [] }),
    supabase
      .from('variations')
      .select('design_id, merch_type_id, price_override')
      .in('design_id', designIds)
      .eq('is_active', true),
  ]);

  const matMap = new Map((materials ?? []).map((m) => [m.material_id, m]));
  const merchMap = new Map(
    (merchTypes ?? []).map((m) => [m.merch_type_id, m])
  );
  const designMap = new Map((designs ?? []).map((d) => [d.design_id, d]));
  const varMap = new Map(
    (variations ?? []).map((v) => [`${v.design_id}:${v.merch_type_id}`, v])
  );

  const hydrated: HydratedCartItem[] = [];

  for (const row of rawCart) {
    const mat = matMap.get(row.material_id);
    const merch = mat ? merchMap.get(mat.merch_type_id) : undefined;
    const front = designMap.get(row.front_design_id);
    const back = row.back_design_id
      ? designMap.get(row.back_design_id)
      : undefined;

    if (!mat || !merch || !front) continue;

    const variation = varMap.get(
      `${row.front_design_id}:${mat.merch_type_id}`
    );
    const baseOrOverride =
      variation?.price_override !== null &&
      variation?.price_override !== undefined
        ? Number(variation.price_override)
        : Number(merch.base_price);

    hydrated.push({
      cart_item_id: row.cart_item_id,
      quantity: row.quantity,
      material_id: mat.material_id,
      material_name: mat.material_name,
      size: mat.size,
      color: mat.color,
      stock: mat.stock,
      merch_code: merch.merch_code,
      merch_name: merch.merch_name,
      requires_size_color: merch.requires_size_color,
      unit_price: baseOrOverride + Number(mat.additional_price),
      back_design_fee:
        back && merch.allows_back_design ? Number(merch.back_design_fee) : 0,
      front_design_code: front.design_code,
      front_design_name: front.design_name,
      back_design_code: back ? back.design_code : null,
      back_design_name: back ? back.design_name : null,
    });
  }

  return hydrated;
}

async function CartContent() {
  const { user, customer } = await getAuthenticatedCustomer();
  if (!user || !customer) {
    return redirect('/login?next=/cart');
  }

  const items = await loadCustomerCartItems(customer.customer_id);

  return (
    <div className="container-md page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Signed in as {customer.full_name}</p>
          <h1 className="page-title">Your Merch Cart</h1>
        </div>
      </div>

      <CartClient initialItems={items} />
    </div>
  );
}

export default function CartPage() {
  return (
    <Suspense
      fallback={
        <div className="container-md page-section">
          <div className="loading-box">Loading your cart...</div>
        </div>
      }
    >
      <CartContent />
    </Suspense>
  );
}
