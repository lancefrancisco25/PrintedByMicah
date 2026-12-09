'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Package, ShoppingBag, User, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import styles from './Navbar.module.css';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/catalogues', label: 'Catalogues' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact & FAQs' },
];

interface SessionSummary {
  signedIn: boolean;
  fullName: string | null;
  role: string | null;
  cartCount: number;
}

export function Navbar() {
  const pathname = usePathname();

  // Tracks whether the mobile drawer menu is open
  const [menuOpen, setMenuOpen] = useState(false);

  // Stores the logged-in user info and current cart item count
  const [session, setSession] = useState<SessionSummary>({
    signedIn: false,
    fullName: null,
    role: null,
    cartCount: 0,
  });

  // Fetch session info and keep cart badge synced when items change
  useEffect(() => {
    async function loadSummary() {
      try {
        const res = await fetch('/api/session-summary', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as SessionSummary;
        setSession(data);
      } catch (err) {
        console.error('Failed to load session summary:', err);
      }
    }

    loadSummary();

    // Update badge immediately when cart items are added or changed
    function handleCartUpdate(event: Event) {
      const detail = (
        event as CustomEvent<{ cartCount?: number; delta?: number }>
      ).detail;

      if (typeof detail?.cartCount === 'number') {
        setSession((prev) => ({ ...prev, cartCount: detail.cartCount! }));
        return;
      }
      if (typeof detail?.delta === 'number') {
        const delta = detail.delta;
        setSession((prev) => ({
          ...prev,
          cartCount: Math.max(0, prev.cartCount + delta),
        }));
      }
      loadSummary();
    }

    window.addEventListener('pbm-cart-updated', handleCartUpdate);

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (
        event === 'SIGNED_IN' ||
        event === 'SIGNED_OUT' ||
        event === 'TOKEN_REFRESHED'
      ) {
        loadSummary();
      }
    });

    return () => {
      window.removeEventListener('pbm-cart-updated', handleCartUpdate);
      subscription.unsubscribe();
    };
  }, [pathname]);

  // Checks if a navigation link matches the current page URL
  function isActive(href: string) {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      <header className={styles.header}>
        <div className={`container ${styles.inner}`}>
          {/* Brand Logo */}
          <Link
            href="/"
            className={styles.brandLink}
            aria-label="PrintedByMicah Home"
          >
            <Image
              src="/images/logo/logo-pictorial.png"
              alt="PrintedByMicah flowerpot mascot"
              width={256}
              height={249}
              sizes="40px"
              className={styles.logoIcon}
            />
            <Image
              src="/images/logo/logo-letter.png"
              alt="PrintedByMicah wordmark"
              width={320}
              height={148}
              sizes="88px"
              className={styles.logoText}
            />
          </Link>

          {/* Desktop Navigation Links */}
          <nav aria-label="Primary Navigation" className={styles.desktopNav}>
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={
                  isActive(link.href)
                    ? `${styles.navLink} ${styles.navLinkActive}`
                    : styles.navLink
                }
              >
                {link.label}
              </Link>
            ))}

            {session.signedIn ? (
              <Link
                href="/orders"
                className={
                  isActive('/orders')
                    ? `${styles.navLink} ${styles.navLinkActive}`
                    : styles.navLink
                }
              >
                My Orders
              </Link>
            ) : null}
          </nav>

          {/* Cart, Account, and Mobile Menu Buttons */}
          <div className={styles.rightGroup}>
            {session.role === 'admin' ? (
              <Link href="/admin" className={styles.adminBtn}>
                <span>Admin</span>
              </Link>
            ) : null}

            <Link href="/cart" className={styles.cartBtn}>
              <ShoppingBag size={16} strokeWidth={2} aria-hidden="true" />
              <span className={styles.cartCount}>{session.cartCount}</span>
              <span className="sr-only">items in Shopping Cart</span>
            </Link>

            <Link href="/login" className={styles.accountBtn}>
              {session.signedIn ? (
                <>
                  <User size={14} aria-hidden="true" />
                  <span className={styles.accountName}>
                    {session.fullName?.split(' ')[0] || 'Account'}
                  </span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              className={styles.menuBtn}
            >
              <Menu size={20} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {menuOpen ? (
        <div
          className={styles.drawerRoot}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div
            className={styles.drawerBackdrop}
            onClick={() => setMenuOpen(false)}
          />

          <div className={styles.drawerPanel}>
            <div className={styles.drawerTop}>
              <div className={styles.drawerBrand}>
                <Image
                  src="/images/logo/logo-pictorial.png"
                  alt="PrintedByMicah icon"
                  width={32}
                  height={32}
                  style={{ objectFit: 'contain' }}
                />
                <span className={styles.drawerTitle}>Menu</span>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                className={styles.closeBtn}
              >
                <X size={16} strokeWidth={2} />
              </button>
            </div>

            <nav aria-label="Mobile links" className={styles.drawerLinks}>
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={
                    isActive(link.href)
                      ? `${styles.drawerLink} ${styles.drawerLinkActive}`
                      : styles.drawerLink
                  }
                >
                  <span>{link.label}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ))}

              <Link
                href="/cart"
                onClick={() => setMenuOpen(false)}
                className={styles.drawerLink}
              >
                <span>Cart ({session.cartCount})</span>
                <span className="badge badge-blue">View</span>
              </Link>

              <Link
                href="/orders"
                onClick={() => setMenuOpen(false)}
                className={styles.drawerLink}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Package size={16} />
                  <span>My Orders</span>
                </span>
                <span aria-hidden="true">→</span>
              </Link>

              {session.role === 'admin' ? (
                <Link
                  href="/admin"
                  onClick={() => setMenuOpen(false)}
                  className={styles.drawerLink}
                >
                  <span>Admin Portal</span>
                  <span className="badge badge-blue">Admin</span>
                </Link>
              ) : null}
            </nav>

            <div className={styles.drawerFooter}>
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="btn btn-pink btn-full"
              >
                {session.signedIn ? (
                  <span>Account ({session.fullName}) →</span>
                ) : (
                  <span>Sign In with Google →</span>
                )}
              </Link>
              <p className={styles.drawerNote}>
                Made-to-order • Strictly no rush orders
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
