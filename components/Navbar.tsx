'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Package, ShoppingBag, User, X } from 'lucide-react';
import { joinClasses } from '@/lib/utils';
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
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const drawerOpen = openForPath === pathname;
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const [session, setSession] = useState<SessionSummary>({
    signedIn: false,
    fullName: null,
    role: null,
    cartCount: 0,
  });

  const openDrawer = () => setOpenForPath(pathname);
  const closeDrawer = () => setOpenForPath(null);

  useEffect(() => {
    let active = true;

    async function loadSummary() {
      try {
        const res = await fetch('/api/session-summary', { cache: 'no-store' });
        if (!res.ok) return;
        const json = (await res.json()) as SessionSummary;
        if (active) setSession(json);
      } catch {
        // Keep last known summary on transient failures
      }
    }

    loadSummary();
    const handleRefresh = (event: Event) => {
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
    };
    window.addEventListener('pbm-cart-updated', handleRefresh);
    return () => {
      active = false;
      window.removeEventListener('pbm-cart-updated', handleRefresh);
    };
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenForPath(null);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen]);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <header className={styles.header}>
        <div className={joinClasses('container', styles.inner)}>
          {/* Brand Logo */}
          <Link
            href="/"
            className={styles.brandLink}
            aria-label="PrintedByMicah Home"
          >
            <Image
              src="/images/logo/logo-pictorial.png"
              alt="PrintedByMicah flowerpot mascot"
              width={1785}
              height={1734}
              sizes="40px"
              className={styles.logoIcon}
              priority
            />
            <Image
              src="/images/logo/logo-letter.png"
              alt="PrintedByMicah wordmark"
              width={1772}
              height={817}
              sizes="88px"
              className={styles.logoText}
              priority
            />
          </Link>

          {/* Desktop Navigation Links */}
          <nav aria-label="Primary Navigation" className={styles.desktopNav}>
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={joinClasses(
                  styles.navLink,
                  isActive(link.href) && styles.navLinkActive
                )}
              >
                {link.label}
              </Link>
            ))}

            {session.signedIn ? (
              <Link
                href="/orders"
                className={joinClasses(
                  styles.navLink,
                  isActive('/orders') && styles.navLinkActive
                )}
              >
                My Orders
              </Link>
            ) : null}
          </nav>

          {/* Right Actions */}
          <div className={styles.rightGroup}>
            {session.role === 'admin' ? (
              <Link href="/admin" className={styles.adminBtn}>
                <span>Admin</span>
              </Link>
            ) : null}

            <Link
              href="/cart"
              className={styles.cartBtn}
            >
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
              ref={menuButtonRef}
              type="button"
              onClick={openDrawer}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              className={styles.menuBtn}
            >
              <Menu size={20} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {drawerOpen ? (
        <div
          className={styles.drawerRoot}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          id="mobile-nav-drawer"
        >
          <div
            className={styles.drawerBackdrop}
            onClick={() => {
              closeDrawer();
              menuButtonRef.current?.focus();
            }}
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
                ref={closeButtonRef}
                type="button"
                onClick={() => {
                  closeDrawer();
                  menuButtonRef.current?.focus();
                }}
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
                  className={joinClasses(
                    styles.drawerLink,
                    isActive(link.href) && styles.drawerLinkActive
                  )}
                >
                  <span>{link.label}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ))}

              <Link href="/cart" className={styles.drawerLink}>
                <span>Cart ({session.cartCount})</span>
                <span className="badge badge-blue">View</span>
              </Link>

              <Link href="/orders" className={styles.drawerLink}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Package size={16} />
                  <span>My Orders</span>
                </span>
                <span aria-hidden="true">→</span>
              </Link>

              {session.role === 'admin' ? (
                <Link href="/admin" className={styles.drawerLink}>
                  <span>Admin Portal</span>
                  <span className="badge badge-blue">Admin</span>
                </Link>
              ) : null}
            </nav>

            <div className={styles.drawerFooter}>
              <Link href="/login" className="btn btn-pink btn-full">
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
