import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

const catalogueCreateSchema = z.object({
  catalogue_code: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[a-z0-9-]+$/, 'Code must be lowercase letters, numbers, and hyphens.'),
  catalogue_name: z.string().trim().min(2).max(100),
  catalogue_description: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  banner_image: z
    .string()
    .trim()
    .max(255)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  is_active: z.boolean().optional().default(true),
});

const cataloguePatchSchema = z.object({
  catalogue_id: z.number().int().positive(),
  catalogue_name: z.string().trim().min(2).max(100).optional(),
  catalogue_description: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
  banner_image: z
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
    const parsed = catalogueCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid catalogue fields.',
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('catalogues')
      .insert(parsed.data)
      .select(
        'catalogue_id, catalogue_code, catalogue_name, catalogue_description, banner_image, is_active, created_at'
      )
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { ok: false, error: 'A catalogue with that code already exists.' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, catalogue: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to create catalogue.' },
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
    const parsed = cataloguePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid catalogue update.',
        },
        { status: 400 }
      );
    }

    const { catalogue_id, ...updates } = parsed.data;
    const hasUpdates = Object.values(updates).some((v) => v !== undefined);

    if (!hasUpdates) {
      return NextResponse.json(
        { ok: false, error: 'No fields to update.' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('catalogues')
      .update(updates)
      .eq('catalogue_id', catalogue_id)
      .select(
        'catalogue_id, catalogue_code, catalogue_name, catalogue_description, banner_image, is_active, created_at'
      )
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, catalogue: data });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to update catalogue.' },
      { status: 400 }
    );
  }
}
