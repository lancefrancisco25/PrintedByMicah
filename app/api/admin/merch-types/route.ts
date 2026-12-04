import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

const merchPatchSchema = z.object({
  merch_type_id: z.number().int().positive(),
  merch_name: z.string().trim().min(2).max(100),
  base_price: z.number().min(0),
  back_design_fee: z.number().min(0),
  is_active: z.boolean(),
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
    const parsed = merchPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid merch type update.',
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: existing } = await admin
      .from('merch_types')
      .select('allows_back_design')
      .eq('merch_type_id', parsed.data.merch_type_id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json(
        { ok: false, error: 'Merch type not found.' },
        { status: 404 }
      );
    }

    const backFee = existing.allows_back_design
      ? parsed.data.back_design_fee
      : 0;

    const { data, error } = await admin
      .from('merch_types')
      .update({
        merch_name: parsed.data.merch_name,
        base_price: parsed.data.base_price,
        back_design_fee: backFee,
        is_active: parsed.data.is_active,
      })
      .eq('merch_type_id', parsed.data.merch_type_id)
      .select(
        'merch_type_id, merch_code, merch_name, category, base_price, requires_size_color, allows_back_design, back_design_fee, is_active'
      )
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, merch_type: data });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to update merch type.' },
      { status: 400 }
    );
  }
}
