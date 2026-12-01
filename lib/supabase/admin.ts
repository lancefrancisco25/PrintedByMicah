import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { getSupabasePublicEnv } from '@/lib/supabase/env';

/**
 * Server-only admin client using SUPABASE_SECRET_KEY (bypasses RLS).
 * MUST ONLY be called after verifying the caller via `requireAdminUser()`.
 */
export function createAdminClient() {
  const { url } = getSupabasePublicEnv();
  const secretKey =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!secretKey) {
    throw new Error(
      'Missing SUPABASE_SECRET_KEY environment variable on server.'
    );
  }

  return createSupabaseClient<Database>(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
