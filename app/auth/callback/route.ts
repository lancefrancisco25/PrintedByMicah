import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ensureCustomerRecord } from '@/lib/auth';

function sanitizeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/orders';
  }
  return rawNext;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const nextPath = sanitizeNextPath(requestUrl.searchParams.get('next'));

  if (!code) {
    const errorUrl = new URL('/login', requestUrl.origin);
    errorUrl.searchParams.set('error', 'missing_code');
    return NextResponse.redirect(errorUrl);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    const errorUrl = new URL('/login', requestUrl.origin);
    errorUrl.searchParams.set('error', 'oauth_failed');
    return NextResponse.redirect(errorUrl);
  }

  await ensureCustomerRecord(supabase, data.user);

  return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
}
