import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

const designCreateSchema = z.object({
  catalogue_id: z.number().int().positive(),
  selection_id: z.number().int().positive().nullable().optional(),
  slot_id: z.number().int().positive().nullable().optional(),
  design_code: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[a-z0-9-]+$/, 'Design code must use lowercase letters, numbers, and hyphens.'),
  design_name: z.string().trim().min(2).max(100),
  display_image: z
    .string()
    .trim()
    .max(255)
    .optional()
    .default(''),
  is_active: z.boolean().optional().default(true),
});

const designPatchSchema = z.object({
  design_id: z.number().int().positive(),
  catalogue_id: z.number().int().positive().optional(),
  selection_id: z.number().int().positive().nullable().optional(),
  slot_id: z.number().int().positive().nullable().optional(),
  design_name: z.string().trim().min(2).max(100).optional(),
  display_image: z.string().trim().max(255).optional(),
  is_active: z.boolean().optional(),
});

export async function POST(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  try {
    const body = await request.json();
    const parsed = designCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid design fields.',
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const selectionId = parsed.data.selection_id ?? null;

    if (selectionId !== null) {
      const { data: sel } = await admin
        .from('selections')
        .select('selection_id, catalogue_id')
        .eq('selection_id', selectionId)
        .maybeSingle();

      if (!sel || sel.catalogue_id !== parsed.data.catalogue_id) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Selected player/group does not belong to the chosen catalogue.',
          },
          { status: 400 }
        );
      }
    }

    const { data: design, error } = await admin
      .from('designs')
      .insert({
        catalogue_id: parsed.data.catalogue_id,
        selection_id: selectionId,
        slot_id: parsed.data.slot_id ?? null,
        design_code: parsed.data.design_code,
        design_name: parsed.data.design_name,
        display_image: parsed.data.display_image ?? '',
        is_active: parsed.data.is_active,
      })
      .select(
        'design_id, catalogue_id, selection_id, slot_id, design_code, design_name, display_image, is_active, created_at'
      )
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { ok: false, error: 'A design with that code already exists.' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    // Auto-create variations for all active merch_types so the new design works immediately
    const { data: merchTypes } = await admin
      .from('merch_types')
      .select('merch_type_id')
      .eq('is_active', true);

    if (merchTypes && merchTypes.length > 0) {
      await admin.from('variations').insert(
        merchTypes.map((m) => ({
          design_id: design.design_id,
          merch_type_id: m.merch_type_id,
          price_override: null,
          is_active: true,
        }))
      );
    }

    return NextResponse.json({ ok: true, design }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to create design.' },
      { status: 400 }
    );
  }
}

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
    const parsed = designPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid design update.',
        },
        { status: 400 }
      );
    }

    const { design_id, ...updates } = parsed.data;
    const hasUpdates = Object.values(updates).some((v) => v !== undefined);

    if (!hasUpdates) {
      return NextResponse.json(
        { ok: false, error: 'No fields to update.' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('designs')
      .update(updates)
      .eq('design_id', design_id)
      .select(
        'design_id, catalogue_id, selection_id, slot_id, design_code, design_name, display_image, is_active, created_at'
      )
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, design: data });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to update design.' },
      { status: 400 }
    );
  }
}
