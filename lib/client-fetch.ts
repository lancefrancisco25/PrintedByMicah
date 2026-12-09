'use client';

import { createClient } from '@/lib/supabase/client';

let inflightRefresh: Promise<boolean> | null = null;

async function refreshBrowserSession(): Promise<boolean> {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  inflightRefresh = (async () => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.refreshSession();
      if (!error && data.session) {
        return true;
      }
      const { data: sessionData } = await supabase.auth.getSession();
      return Boolean(sessionData.session);
    } catch {
      return false;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

/**
 * Wrapper around `fetch` for authenticated endpoints:
 * - Always sends same-origin cookies (`credentials: 'same-origin'`).
 * - On HTTP 401, refreshes the Supabase browser session once (deduplicated)
 *   and retries the request automatically before returning 401.
 */
export async function fetchWithAuth(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const reqInit: RequestInit = {
    credentials: 'same-origin',
    ...init,
  };

  const res = await fetch(input, reqInit);
  if (res.status !== 401) {
    return res;
  }

  const refreshed = await refreshBrowserSession();
  if (!refreshed) {
    return res;
  }

  return fetch(input, reqInit);
}
