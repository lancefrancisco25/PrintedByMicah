import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

const selectionCreateSchema = z.object({
  catalogue_id: z.number().int().positive(),
  selection_code: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[a-z0-9-]+$/, 'Selection code must use lowercase letters, numbers, and hyphens.'),
  selection_name: z.string().trim().min(2).max(100),
  selection_description: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  display_image: z
    .string()
    .trim()
    .max(255)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  is_active: z.boolean().optional().default(true),
});

const selectionPatchSchema = z.object({
  selection_id: z.number().int().positive(),
  catalogue_id: z.number().int().positive().optional(),
  selection_name: z.string().trim().min(2).max(100).optional(),
  selection_description: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
  display_image: z
    .string()
    .trim()
    .max(255)
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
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
    const parsed = selectionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid selection fields.',
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('selections')
      .insert(parsed.data)
      .select(
        'selection_id, catalogue_id, selection_code, selection_name, selection_description, display_image, is_active, created_at'
      )
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { ok: false, error: 'A selection with that code already exists.' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, selection: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to create selection.' },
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
    const parsed = selectionPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid selection update.',
        },
        { status: 400 }
      );
    }

    const { selection_id, ...updates } = parsed.data;
    const hasUpdates = Object.values(updates).some((v) => v !== undefined);

    if (!hasUpdates) {
      return NextResponse.json(
        { ok: false, error: 'No fields to update.' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('selections')
      .update(updates)
      .eq('selection_id', selection_id)
      .select(
        'selection_id, catalogue_id, selection_code, selection_name, selection_description, display_image, is_active, created_at'
      )
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, selection: data });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to update selection.' },
      { status: 400 }
    );
  }
}
