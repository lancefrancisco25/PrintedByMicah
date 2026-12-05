import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

const createQrSchema = z.object({
  label: z.string().trim().min(1, 'Enter a label (e.g. GCash - Micah).').max(100),
  payment_method: z.enum(['GCash', 'Bank Transfer']).default('GCash'),
  qr_image_url: z
    .string()
    .trim()
    .min(1, 'Upload a QR image first.')
    .max(500)
    .refine(
      (v) => v.startsWith('https://') || v.startsWith('http://') || v.startsWith('/'),
      'QR image URL must start with https://, http://, or /.'
    ),
});

const patchQrSchema = z.object({
  qr_id: z.number().int().positive(),
  is_active: z.boolean().optional(),
  label: z.string().trim().min(1).max(100).optional(),
  payment_method: z.enum(['GCash', 'Bank Transfer']).optional(),
});

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('payment_qr_codes')
    .select('qr_id, label, payment_method, qr_image_url, is_active, created_at')
    .order('is_active', { ascending: false })
    .order('qr_id', { ascending: false });

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, qrCodes: data ?? [] });
}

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
    const parsed = createQrSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid QR data.' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('payment_qr_codes')
      .insert({
        label: parsed.data.label,
        payment_method: parsed.data.payment_method,
        qr_image_url: parsed.data.qr_image_url,
        is_active: true,
      })
      .select('qr_id, label, payment_method, qr_image_url, is_active, created_at')
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, qrCode: data });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Could not save payment QR code.' },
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
    const parsed = patchQrSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid update.' },
        { status: 400 }
      );
    }

    const { qr_id, ...updates } = parsed.data;
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('payment_qr_codes')
      .update(updates)
      .eq('qr_id', qr_id)
      .select('qr_id, label, payment_method, qr_image_url, is_active, created_at')
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, qrCode: data });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Could not update payment QR code.' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  const { searchParams } = new URL(request.url);
  const qrId = Number(searchParams.get('qrId'));
  if (!Number.isInteger(qrId) || qrId <= 0) {
    return NextResponse.json(
      { ok: false, error: 'Valid qrId is required.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('payment_qr_codes')
    .delete()
    .eq('qr_id', qrId);

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
