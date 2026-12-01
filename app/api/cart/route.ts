import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedCustomer } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

const addCartSchema = z.object({
  material_id: z.number().int().positive(),
  front_design_id: z.number().int().positive(),
  back_design_id: z.number().int().positive().nullable().optional(),
  quantity: z.number().int().min(1).max(100),
});

const updateQtySchema = z.object({
  cart_item_id: z.number().int().positive(),
  quantity: z.number().int().min(1).max(100),
});

export async function POST(request: Request) {
  const { user, customer } = await getAuthenticatedCustomer();
  if (!user || !customer) {
    return NextResponse.json(
      { ok: false, error: 'Please sign in with Google to add items to cart.' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = addCartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid cart item payload.',
        },
        { status: 400 }
      );
    }

    const { material_id, front_design_id, quantity } = parsed.data;
    const back_design_id = parsed.data.back_design_id ?? null;

    const supabase = await createClient();

    // Verify material & merch_type rules
    const { data: material, error: matErr } = await supabase
      .from('materials')
      .select('material_id, merch_type_id, stock, is_active')
      .eq('material_id', material_id)
      .maybeSingle();

    if (matErr || !material || !material.is_active) {
      return NextResponse.json(
        { ok: false, error: 'Selected material blank is unavailable.' },
        { status: 400 }
      );
    }

    if (material.stock < quantity) {
      return NextResponse.json(
        {
          ok: false,
          error: `Only ${material.stock} blank(s) available in stock.`,
        },
        { status: 409 }
      );
    }

    if (back_design_id !== null) {
      const { data: merchType } = await supabase
        .from('merch_types')
        .select('allows_back_design')
        .eq('merch_type_id', material.merch_type_id)
        .maybeSingle();

      if (!merchType?.allows_back_design) {
        return NextResponse.json(
          { ok: false, error: 'Back design is not allowed for this merch type.' },
          { status: 400 }
        );
      }
    }

    // Check if an identical configuration already exists in customer's cart
    let existingQuery = supabase
      .from('cart_items')
      .select('cart_item_id, quantity')
      .eq('customer_id', customer.customer_id)
      .eq('material_id', material_id)
      .eq('front_design_id', front_design_id);

    existingQuery =
      back_design_id === null
        ? existingQuery.is('back_design_id', null)
        : existingQuery.eq('back_design_id', back_design_id);

    const { data: existingItem } = await existingQuery.maybeSingle();

    if (existingItem) {
      const nextQty = existingItem.quantity + quantity;
      if (nextQty > material.stock) {
        return NextResponse.json(
          {
            ok: false,
            error: `Cannot add ${quantity} more — you already have ${existingItem.quantity} in your cart and only ${material.stock} blank(s) are in stock.`,
          },
          { status: 409 }
        );
      }

      const { error: updErr } = await supabase
        .from('cart_items')
        .update({ quantity: nextQty })
        .eq('cart_item_id', existingItem.cart_item_id)
        .eq('customer_id', customer.customer_id);

      if (updErr) {
        return NextResponse.json(
          { ok: false, error: updErr.message },
          { status: 400 }
        );
      }

      return NextResponse.json({
        ok: true,
        cart_item_id: existingItem.cart_item_id,
        quantity: nextQty,
      });
    }

    const { data: inserted, error: insErr } = await supabase
      .from('cart_items')
      .insert({
        customer_id: customer.customer_id,
        material_id,
        front_design_id,
        back_design_id,
        quantity,
      })
      .select('cart_item_id, quantity')
      .single();

    if (insErr) {
      return NextResponse.json(
        { ok: false, error: insErr.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        cart_item_id: inserted.cart_item_id,
        quantity: inserted.quantity,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to add item to cart.' },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const { user, customer } = await getAuthenticatedCustomer();
  if (!user || !customer) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required.' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = updateQtySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: item } = await supabase
      .from('cart_items')
      .select('cart_item_id, material_id')
      .eq('cart_item_id', parsed.data.cart_item_id)
      .eq('customer_id', customer.customer_id)
      .maybeSingle();

    if (!item) {
      return NextResponse.json(
        { ok: false, error: 'Cart item not found.' },
        { status: 404 }
      );
    }

    const { data: material } = await supabase
      .from('materials')
      .select('stock')
      .eq('material_id', item.material_id)
      .maybeSingle();

    const stock = material?.stock ?? 0;
    if (parsed.data.quantity > stock) {
      return NextResponse.json(
        { ok: false, error: `Only ${stock} blank(s) available in stock.` },
        { status: 409 }
      );
    }

    const { error } = await supabase
      .from('cart_items')
      .update({ quantity: parsed.data.quantity })
      .eq('cart_item_id', item.cart_item_id)
      .eq('customer_id', customer.customer_id);

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, quantity: parsed.data.quantity });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to update cart item.' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const { user, customer } = await getAuthenticatedCustomer();
  if (!user || !customer) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required.' },
      { status: 401 }
    );
  }

  const url = new URL(request.url);
  const idParam = url.searchParams.get('id');
  const cartItemId = Number(idParam);
  if (!Number.isInteger(cartItemId) || cartItemId <= 0) {
    return NextResponse.json(
      { ok: false, error: 'Invalid cart item id.' },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('cart_item_id', cartItemId)
    .eq('customer_id', customer.customer_id);

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
