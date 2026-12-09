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

  // Tracks Google Sign-In redirect and Sign-Out button loading states
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Redirects user to Google OAuth sign-in via Supabase Auth
  async function handleGoogleSignIn() {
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
        alert(error.message);
        setLoadingGoogle(false);
      }
    } catch (err) {
      console.error('Google Sign-In error:', err);
      alert('Could not start Google Sign-In. Please try again.');
      setLoadingGoogle(false);
    }
  }

  // Signs out the current user and refreshes the page
  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push('/');
      router.refresh();
    } catch (err) {
      console.error('Sign-out error:', err);
    } finally {
      setSigningOut(false);
    }
  }

  // Signed-in account view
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

  // Signed-out login card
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

        {authError ? (
          <p
            style={{
              marginTop: 14,
              fontSize: 13,
              fontWeight: 600,
              color: 'var(--red-text)',
            }}
          >
            Sign-in could not be completed. Please try again.
          </p>
        ) : null}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loadingGoogle}
          className="btn btn-pink btn-full"
          style={{ marginTop: 24 }}
        >
          <span>
            {loadingGoogle
              ? 'Redirecting to Google...'
              : 'Continue with Google'}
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
