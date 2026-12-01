'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, Package, ShieldCheck, ShoppingBag } from 'lucide-react';
import { ProfileSettingsPanel } from '@/components/ProfileSettingsPanel';
import { isPermittedAdminEmail } from '@/lib/admin-constants';
import type { CustomerRow } from '@/lib/auth';
import { createClient } from '@/lib/supabase/client';

interface LoginClientProps {
  customer: CustomerRow | null;
  nextPath: string;
  authError: string | null;
}

export function LoginClient({
  customer,
  nextPath,
  authError,
}: LoginClientProps) {
  const router = useRouter();
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setLocalError(null);
    setLoadingGoogle(true);
    try {
      const supabase = createClient();
      const callbackUrl = new URL('/auth/callback', window.location.origin);
      if (nextPath && nextPath.startsWith('/')) {
        callbackUrl.searchParams.set('next', nextPath);
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl.toString(),
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        setLocalError(error.message);
        setLoadingGoogle(false);
      }
    } catch {
      setLocalError('Could not start Google Sign-In. Please try again.');
      setLoadingGoogle(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push('/');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const displayError =
    localError ||
    (authError === 'oauth_failed'
      ? 'Google sign-in could not be completed. Please try again.'
      : authError === 'missing_code'
        ? 'Missing OAuth verification code. Please sign in again.'
        : null);

  if (customer) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Account Overview Card */}
        <div className="rounded-2xl border border-black bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-black/15 pb-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-black bg-[#ADD0E4] px-3 py-0.5 font-heading text-xs font-bold text-black uppercase">
                  Signed In
                </span>
                {isPermittedAdminEmail(customer.email) ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-black bg-[#FA98A5] px-3 py-0.5 font-heading text-xs font-bold text-black uppercase">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Admin
                  </span>
                ) : null}
              </div>
              <h1 className="mt-2 font-heading text-2xl font-bold text-black sm:text-3xl">
                {customer.full_name}
              </h1>
              <p className="text-sm text-[#3F3F46]">{customer.email}</p>
            </div>

            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-black bg-white px-5 py-2.5 font-heading text-xs font-bold text-black transition-colors hover:bg-[#FFF9F3] disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
            </button>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/cart"
              className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-5 py-2.5 font-heading text-xs font-bold text-black sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>View Cart</span>
            </Link>
            <Link
              href="/orders"
              className="inline-flex items-center gap-2 rounded-full border border-black bg-[#ADD0E4] px-5 py-2.5 font-heading text-xs font-bold text-black sm:text-sm"
            >
              <Package className="h-4 w-4" />
              <span>My Orders &amp; Tracking</span>
            </Link>
            <Link
              href="/catalogues"
              className="inline-flex items-center gap-2 rounded-full border border-black bg-white px-5 py-2.5 font-heading text-xs font-bold text-black hover:bg-[#FFF9F3] sm:text-sm"
            >
              <span>Browse Catalogues →</span>
            </Link>
            {isPermittedAdminEmail(customer.email) ? (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FFF9F3] px-5 py-2.5 font-heading text-xs font-bold text-black hover:bg-[#FA98A5]/45 sm:text-sm"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Portal</span>
              </Link>
            ) : null}
          </div>
        </div>

        {/* Profile Settings Form */}
        <ProfileSettingsPanel customer={customer} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-2xl border border-black bg-white p-7 text-center sm:p-10">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-black bg-[#ADD0E4]">
          <div className="relative h-11 w-11">
            <Image
              src="/images/logo/logo-pictorial.png"
              alt="PrintedByMicah mascot"
              fill
              sizes="44px"
              className="object-contain"
            />
          </div>
        </div>

        <span className="inline-block rounded-full border border-black bg-[#FA98A5] px-3.5 py-1 font-heading text-xs font-bold tracking-wider text-black uppercase">
          Customer &amp; Studio Account
        </span>

        <h1 className="mt-4 font-heading text-3xl font-bold tracking-tight text-black">
          Sign In to PrintedByMicah
        </h1>

        <p className="mt-2.5 text-sm leading-relaxed text-[#3F3F46]">
          Sign in with Google to save your custom merch cart, pre-fill your
          delivery address, submit cashless payments, and track every order.
        </p>

        {displayError ? (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-black bg-[#FA98A5]/50 px-4 py-3 text-left text-xs font-semibold text-black"
          >
            {displayError}
          </div>
        ) : null}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loadingGoogle}
          className="mt-6 inline-flex w-full items-center justify-center gap-3 rounded-full border border-black bg-[#FA98A5] px-6 py-3.5 font-heading text-sm font-bold text-black disabled:opacity-60"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5 shrink-0"
          >
            <path
              fill="#000000"
              d="M21.35 11.1H12v3.8h5.35c-.25 1.35-1.02 2.5-2.18 3.27v2.72h3.52c2.06-1.9 3.26-4.7 3.26-8.02 0-.6-.06-1.18-.17-1.77h-.43Z"
            />
            <path
              fill="#000000"
              d="M12 22c2.95 0 5.43-.98 7.24-2.65l-3.52-2.72c-.98.66-2.23 1.05-3.72 1.05-2.86 0-5.29-1.93-6.16-4.53H2.2v2.8C4 19.53 7.72 22 12 22Z"
            />
            <path
              fill="#000000"
              d="M5.84 13.15A6.01 6.01 0 0 1 5.52 11c0-.75.13-1.48.32-2.15V6.05H2.2A9.98 9.98 0 0 0 1 11c0 1.61.39 3.14 1.2 4.95l3.64-2.8Z"
            />
            <path
              fill="#000000"
              d="M12 4.32c1.61 0 3.05.55 4.19 1.64l3.14-3.14C17.42 1.05 14.95 0 12 0 7.72 0 4 2.47 2.2 6.05l3.64 2.8C6.71 6.25 9.14 4.32 12 4.32Z"
            />
          </svg>
          <span>
            {loadingGoogle ? 'Redirecting to Google...' : 'Continue with Google'}
          </span>
        </button>

        <div className="mt-6 rounded-xl border border-black bg-[#FFF9F3] px-4 py-3 text-xs text-[#3F3F46]">
          Made-to-order • Cashless (GCash / Bank Transfer) • Delivery-only
          nationwide
        </div>
      </div>
    </div>
  );
}
