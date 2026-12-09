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

const CUSTOMER_COLUMNS =
  'customer_id, auth_user_id, google_id, full_name, email, phone_number, default_address, role, created_at';

async function promoteAdminIfPermitted(
  customer: CustomerRow,
  userEmail?: string | null
): Promise<CustomerRow> {
  if (!isPermittedAdminEmail(userEmail) || customer.role === 'admin') {
    return customer;
  }
  try {
    const adminSb = createAdminClient();
    const { data: promoted } = await adminSb
      .from('customers')
      .update({ role: 'admin' })
      .eq('customer_id', customer.customer_id)
      .select(CUSTOMER_COLUMNS)
      .maybeSingle();
    if (promoted) return promoted;
  } catch {
    // Fallback if SUPABASE_SECRET_KEY is missing in env
  }
  return customer;
}

/**
 * Ensures an authenticated Supabase Auth user has a corresponding row in
 * `public.customers` (preserving existing phone_number, default_address, role).
 */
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
    return promoteAdminIfPermitted(existing, user.email);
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

  const { data: inserted } = await supabase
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

  if (inserted) {
    return promoteAdminIfPermitted(inserted, user.email);
  }

  // Fallback via admin client if RLS or email/google_id collision blocked insert
  try {
    const adminSb = createAdminClient();

    const { data: byAuthId } = await adminSb
      .from('customers')
      .select(CUSTOMER_COLUMNS)
      .eq('auth_user_id', user.id)
      .maybeSingle();
    if (byAuthId) {
      return promoteAdminIfPermitted(byAuthId, user.email);
    }

    if (user.email) {
      const { data: byEmail } = await adminSb
        .from('customers')
        .select(CUSTOMER_COLUMNS)
        .ilike('email', user.email.trim())
        .maybeSingle();

      if (byEmail) {
        const { data: linked } = await adminSb
          .from('customers')
          .update({
            auth_user_id: user.id,
            ...(googleId && !byEmail.google_id ? { google_id: googleId } : {}),
            ...(isPermittedAdminEmail(user.email) ? { role: 'admin' } : {}),
          })
          .eq('customer_id', byEmail.customer_id)
          .select(CUSTOMER_COLUMNS)
          .maybeSingle();
        if (linked) return linked;
        return promoteAdminIfPermitted(byEmail, user.email);
      }
    }

    const { data: adminInserted } = await adminSb
      .from('customers')
      .insert({
        auth_user_id: user.id,
        google_id: googleId,
        full_name: fullName,
        email,
        phone_number: null,
        default_address: null,
        role: isPermittedAdminEmail(user.email) ? 'admin' : 'customer',
      })
      .select(CUSTOMER_COLUMNS)
      .maybeSingle();

    if (adminInserted) return adminInserted;
  } catch {
    // Ignore if secret key unavailable
  }

  return null;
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

export async function requireAdminUser(): Promise<
  | {
      ok: true;
      user: User;
      customer: CustomerRow;
    }
  | {
      ok: false;
      status: 401 | 403;
      error: string;
    }
> {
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
