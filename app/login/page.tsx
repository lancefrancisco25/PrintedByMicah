import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginClient } from '@/components/LoginClient';
import { getAuthenticatedCustomer } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Sign In & Profile',
  description:
    'Sign in with Google to manage your cart, saved delivery address, and PrintedByMicah orders.',
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const [{ customer }, resolvedSearch] = await Promise.all([
    getAuthenticatedCustomer(),
    searchParams,
  ]);

  const nextPath =
    resolvedSearch.next &&
    resolvedSearch.next.startsWith('/') &&
    !resolvedSearch.next.startsWith('//')
      ? resolvedSearch.next
      : '/orders';

  return (
    <LoginClient
      customer={customer}
      nextPath={nextPath}
      authError={resolvedSearch.error ?? null}
    />
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <section className="container-md page-section">
      <Suspense
        fallback={
          <div className="loading-box" style={{ maxWidth: 448, margin: '0 auto' }}>
            Checking session...
          </div>
        }
      >
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
