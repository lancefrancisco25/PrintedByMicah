import { NextResponse } from 'next/server';
import { getAuthenticatedCustomer } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { profileUpdateSchema } from '@/lib/validation';

export async function GET() {
  const { user, customer } = await getAuthenticatedCustomer();
  if (!user || !customer) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required.' },
      { status: 401 }
    );
  }
  return NextResponse.json({ ok: true, customer });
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
    const parsed = profileUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid profile fields.',
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from('customers')
      .update({
        full_name: parsed.data.full_name,
        phone_number: parsed.data.phone_number,
        default_address: parsed.data.default_address,
      })
      .eq('auth_user_id', user.id)
      .select(
        'customer_id, auth_user_id, google_id, full_name, email, phone_number, default_address, role, created_at'
      )
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, customer: data });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Could not update profile.' },
      { status: 400 }
    );
  }
}
