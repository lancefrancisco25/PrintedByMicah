import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

const materialPatchSchema = z.object({
  material_id: z.number().int().positive(),
  stock: z.number().int().min(0, 'Stock cannot be negative.').max(100000),
  is_active: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  try {
    const body = await request.json();
    const parsed = materialPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid material update.',
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const updates: { stock: number; is_active?: boolean } = {
      stock: parsed.data.stock,
    };
    if (typeof parsed.data.is_active === 'boolean') {
      updates.is_active = parsed.data.is_active;
    }

    const { data, error } = await admin
      .from('materials')
      .update(updates)
      .eq('material_id', parsed.data.material_id)
      .select(
        'material_id, merch_type_id, material_name, size, color, additional_price, stock, is_active'
      )
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, material: data });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to update material stock.' },
      { status: 400 }
    );
  }
}
