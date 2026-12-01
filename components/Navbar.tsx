'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Package, ShoppingBag, User, X } from 'lucide-react';
import { cn } from 'cn';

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
        // Keep last known summary
      }
    }

    loadSummary();
    const handleRefresh = (event: Event) => {
      const detail = (
        event as CustomEvent<{ cartCount?: number; delta?: number }>
      ).detail;
      if (typeof detail?.cartCount === 'number') {
        const nextCount = detail.cartCount;
        setSession((prev) => ({ ...prev, cartCount: nextCount }));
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
      <header className="sticky top-0 z-40 w-full border-b border-black bg-[#FFF9F3]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Pictorial + Letter Logo */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
            aria-label="PrintedByMicah Home"
          >
            <Image
              src="/images/logo/logo-pictorial.png"
              alt="PrintedByMicah flowerpot mascot"
              width={1785}
              height={1734}
              sizes="40px"
              className="h-9 w-auto shrink-0 object-contain sm:h-10"
              priority
            />
            <Image
              src="/images/logo/logo-letter.png"
              alt="PrintedByMicah wordmark"
              width={1772}
              height={817}
              sizes="88px"
              className="h-8 w-auto shrink-0 object-contain sm:h-9"
              priority
            />
          </Link>

          {/* Center: Desktop Nav Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-1 md:flex lg:gap-2"
          >
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'whitespace-nowrap rounded-full px-2.5 py-1.5 font-heading text-xs font-bold text-black transition-colors lg:px-3.5 lg:text-sm',
                    active
                      ? 'border border-black bg-[#FA98A5]'
                      : 'border border-transparent hover:border-black hover:bg-white'
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            {session.signedIn ? (
              <Link
                href="/orders"
                className={cn(
                  'whitespace-nowrap rounded-full px-2.5 py-1.5 font-heading text-xs font-bold text-black transition-colors lg:px-3.5 lg:text-sm',
                  isActive('/orders')
                    ? 'border border-black bg-[#FA98A5]'
                    : 'border border-transparent hover:border-black hover:bg-white'
                )}
              >
                My Orders
              </Link>
            ) : null}
          </nav>

          {/* Right: Cart, Sign In / Account, Admin + Mobile Hamburger */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {session.role === 'admin' ? (
              <Link
                href="/admin"
                className="hidden items-center gap-1.5 rounded-full border border-black bg-[#ADD0E4] px-3 py-1.5 font-heading text-xs font-bold text-black transition-colors hover:bg-[#FA98A5] lg:inline-flex"
              >
                <span>Admin</span>
              </Link>
            ) : null}

            <Link
              href="/cart"
              aria-label={`Shopping Cart (${session.cartCount} items)`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-black bg-white text-black transition-transform hover:-translate-y-0.5"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={2} />
              <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border border-black bg-[#FA98A5] px-1 text-[11px] font-bold text-black">
                {session.cartCount}
              </span>
            </Link>

            <Link
              href="/login"
              className="hidden items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-black bg-[#FA98A5] px-4 py-2 font-heading text-xs font-bold text-black md:inline-flex lg:text-sm"
            >
              {session.signedIn ? (
                <>
                  <User className="h-3.5 w-3.5" />
                  <span className="max-w-24 truncate">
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black bg-white text-black md:hidden"
            >
              <Menu className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Height Slide-Out Drawer */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          id="mobile-nav-drawer"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={() => {
              closeDrawer();
              menuButtonRef.current?.focus();
            }}
          />

          {/* Slide-out Panel */}
          <div className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col border-l border-black bg-[#FFF9F3]">
            <div className="flex h-16 items-center justify-between border-b border-black px-4">
              <div className="flex items-center gap-2">
                <span className="relative block h-8 w-8">
                  <Image
                    src="/images/logo/logo-pictorial.png"
                    alt="PrintedByMicah icon"
                    fill
                    sizes="32px"
                    className="object-contain"
                  />
                </span>
                <span className="font-heading text-base font-bold text-black">
                  Menu
                </span>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => {
                  closeDrawer();
                  menuButtonRef.current?.focus();
                }}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black bg-white text-black"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>

            <nav
              aria-label="Mobile links"
              className="flex flex-1 flex-col divide-y divide-black overflow-y-auto border-b border-black"
            >
              {NAV_LINKS.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      'flex items-center justify-between px-5 py-4 font-heading text-base font-bold text-black transition-colors',
                      active ? 'bg-[#FA98A5]' : 'bg-[#FFF9F3] hover:bg-white'
                    )}
                  >
                    <span>{link.label}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                );
              })}

              <Link
                href="/cart"
                className="flex items-center justify-between bg-[#FFF9F3] px-5 py-4 font-heading text-base font-bold text-black hover:bg-white"
              >
                <span>Cart ({session.cartCount})</span>
                <span className="rounded-full border border-black bg-[#ADD0E4] px-2 py-0.5 text-xs">
                  View
                </span>
              </Link>

              <Link
                href="/orders"
                className="flex items-center justify-between bg-[#FFF9F3] px-5 py-4 font-heading text-base font-bold text-black hover:bg-white"
              >
                <span className="inline-flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  <span>My Orders</span>
                </span>
                <span aria-hidden="true">→</span>
              </Link>

              {session.role === 'admin' ? (
                <Link
                  href="/admin"
                  className="flex items-center justify-between bg-[#FFF9F3] px-5 py-4 font-heading text-base font-bold text-black hover:bg-white"
                >
                  <span>Admin Portal</span>
                  <span className="rounded-full border border-black bg-[#ADD0E4] px-2 py-0.5 text-xs">
                    Admin
                  </span>
                </Link>
              ) : null}
            </nav>

            <div className="space-y-3 bg-white p-5">
              <Link
                href="/login"
                className="flex w-full items-center justify-center gap-2 rounded-full border border-black bg-[#FA98A5] px-5 py-3 font-heading text-sm font-bold text-black"
              >
                {session.signedIn ? (
                  <span>Account ({session.fullName}) →</span>
                ) : (
                  <span>Sign In with Google →</span>
                )}
              </Link>
              <p className="text-center text-xs text-[#3F3F46]">
                Made-to-order • Strictly no rush orders
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
