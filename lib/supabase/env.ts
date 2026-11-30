function normalizeSupabaseUrl(rawUrl: string): string {
  try {
    return new URL(rawUrl).origin;
  } catch {
    return rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
  }
}

export function getSupabasePublicEnv(): {
  url: string;
  publishableKey: string;
} {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!rawUrl || !publishableKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY environment variables.'
    );
  }

  return {
    url: normalizeSupabaseUrl(rawUrl),
    publishableKey,
  };
}
