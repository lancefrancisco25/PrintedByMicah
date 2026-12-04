import type { User } from '@supabase/supabase-js';
import {
  isPermittedAdminEmail,
  PERMITTED_ADMIN_EMAIL,
} from '@/lib/admin-constants';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/types/database';

export type CustomerRow = Database['public']['Tables']['customers']['Row'];
export { isPermittedAdminEmail, PERMITTED_ADMIN_EMAIL };

export interface AuthCustomerContext {
  user: User | null;
  customer: CustomerRow | null;
}

/**
 * Ensures an authenticated Supabase Auth user has a corresponding row in
 * `public.customers` (preserving existing phone_number, default_address, role).
 */
const CUSTOMER_COLUMNS =
  'customer_id, auth_user_id, google_id, full_name, email, phone_number, default_address, role, created_at';

export async function ensureCustomerRecord(
  supabase: Awaited<ReturnType<typeof createClient>>,
  user: User
): Promise<CustomerRow | null> {
  const { data: existing } = await supabase
    .from('customers')
    .select(CUSTOMER_COLUMNS)
    .eq('auth_user_id', user.id)
    .maybeSingle();

  if (existing) {
    if (isPermittedAdminEmail(user.email) && existing.role !== 'admin') {
      try {
        const adminSb = createAdminClient();
        const { data: promoted } = await adminSb
          .from('customers')
          .update({ role: 'admin' })
          .eq('customer_id', existing.customer_id)
          .select(CUSTOMER_COLUMNS)
          .maybeSingle();
        if (promoted) return promoted;
      } catch {
        // Fallback if SUPABASE_SECRET_KEY is missing in env
      }
    }
    return existing;
  }

  const meta = user.user_metadata ?? {};
  const fullName = String(
    meta.full_name ||
      meta.name ||
      user.email?.split('@')[0] ||
      'PrintedByMicah Customer'
  ).slice(0, 100);
  const googleId =
    typeof meta.sub === 'string' && meta.sub.trim() ? meta.sub.trim() : null;
  const email = user.email || `${user.id}@placeholder.local`;

  const { data: inserted, error: insertError } = await supabase
    .from('customers')
    .insert({
      auth_user_id: user.id,
      google_id: googleId,
      full_name: fullName,
      email,
      phone_number: null,
      default_address: null,
    })
    .select(CUSTOMER_COLUMNS)
    .maybeSingle();

  if (insertError) {
    const { data: retried } = await supabase
      .from('customers')
      .select(CUSTOMER_COLUMNS)
      .eq('auth_user_id', user.id)
      .maybeSingle();
    return retried ?? null;
  }

  if (inserted && isPermittedAdminEmail(user.email) && inserted.role !== 'admin') {
    try {
      const adminSb = createAdminClient();
      const { data: promoted } = await adminSb
        .from('customers')
        .update({ role: 'admin' })
        .eq('customer_id', inserted.customer_id)
        .select(CUSTOMER_COLUMNS)
        .maybeSingle();
      if (promoted) return promoted;
    } catch {
      // Ignore if secret key unavailable
    }
  }

  return inserted ?? null;
}

export async function getAuthenticatedCustomer(): Promise<AuthCustomerContext> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, customer: null };
  }

  const customer = await ensureCustomerRecord(supabase, user);
  return { user, customer };
}

export async function requireAdminUser(): Promise<{
  ok: true;
  user: User;
  customer: CustomerRow;
} | {
  ok: false;
  status: 401 | 403;
  error: string;
}> {
  const { user, customer } = await getAuthenticatedCustomer();
  if (!user || !customer) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }
  if (!isPermittedAdminEmail(user.email)) {
    return {
      ok: false,
      status: 403,
      error: `Admin access is restricted to ${PERMITTED_ADMIN_EMAIL}.`,
    };
  }
  return { ok: true, user, customer };
}
