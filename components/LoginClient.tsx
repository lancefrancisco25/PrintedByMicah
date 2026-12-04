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
import styles from './Account.module.css';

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
      <div className={styles.accountStack}>
        <div className="card card-padded">
          <div className={styles.profileHeader}>
            <div>
              <div className={styles.badgeRow}>
                <span className="badge badge-blue">Signed In</span>
                {isPermittedAdminEmail(customer.email) ? (
                  <span className="badge badge-pink">
                    <ShieldCheck size={14} />
                    Admin
                  </span>
                ) : null}
              </div>
              <h1 className={styles.userName}>{customer.full_name}</h1>
              <p className={styles.userEmail}>{customer.email}</p>
            </div>

            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="btn btn-white btn-sm"
              style={{ alignSelf: 'flex-start' }}
            >
              <LogOut size={14} />
              <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
            </button>
          </div>

          <div className="btn-row" style={{ marginTop: 20 }}>
            <Link href="/cart" className="btn btn-pink btn-sm">
              <ShoppingBag size={16} />
              <span>View Cart</span>
            </Link>
            <Link href="/orders" className="btn btn-blue btn-sm">
              <Package size={16} />
              <span>My Orders &amp; Tracking</span>
            </Link>
            <Link href="/catalogues" className="btn btn-white btn-sm">
              <span>Browse Catalogues →</span>
            </Link>
            {isPermittedAdminEmail(customer.email) ? (
              <Link
                href="/admin"
                className="btn btn-white btn-sm"
                style={{ backgroundColor: 'var(--cream)' }}
              >
                <ShieldCheck size={16} />
                <span>Admin Portal</span>
              </Link>
            ) : null}
          </div>
        </div>

        <ProfileSettingsPanel customer={customer} />
      </div>
    );
  }

  return (
    <div className={styles.loginCard}>
      <div className="card card-padded" style={{ padding: '36px 28px' }}>
        <div className={styles.mascotBadge}>
          <Image
            src="/images/logo/logo-pictorial.png"
            alt="PrintedByMicah mascot"
            width={44}
            height={44}
            style={{ objectFit: 'contain' }}
          />
        </div>

        <span className="badge badge-pink">Quick Google Sign-In</span>

        <h1 className={styles.loginTitle}>Welcome Back</h1>

        <p className="muted-text" style={{ marginTop: 10 }}>
          Sign in with Google to save your cart, store your shipping address,
          and track every order from print to doorstep.
        </p>

        {displayError ? (
          <div
            role="alert"
            className="alert-error"
            style={{ marginTop: 20, textAlign: 'left' }}
          >
            {displayError}
          </div>
        ) : null}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loadingGoogle}
          className="btn btn-pink btn-full"
          style={{ marginTop: 24 }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width={20}
            height={20}
            style={{ flexShrink: 0 }}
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

        <div className={styles.loginNote}>
          Made-to-order • Cashless (GCash / Bank Transfer) • Delivery-only
          nationwide
        </div>
      </div>
    </div>
  );
}
