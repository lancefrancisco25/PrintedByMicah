'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Boxes, ClipboardList } from 'lucide-react';
import styles from './Admin.module.css';

// Top navigation bar shared across Admin Order Queue and Inventory pages
export function AdminShellNav({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();
  const isOrders =
    pathname === '/admin' || pathname.startsWith('/admin/orders');
  const isInventory = pathname.startsWith('/admin/inventory');

  return (
    <div className={styles.shellHeader}>
      <div>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span className="badge badge-pink">Studio Admin</span>
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              color: 'var(--gray-text)',
            }}
          >
            {adminEmail}
          </span>
        </div>
        <h1 className="page-title" style={{ marginTop: 8 }}>
          PrintedByMicah Seller Portal
        </h1>
      </div>

      <nav aria-label="Admin sections" className="btn-row" style={{ gap: 8 }}>
        <Link
          href="/admin"
          className={
            isOrders ? 'pill-tab pill-tab-active' : 'pill-tab btn-white'
          }
        >
          <ClipboardList size={16} />
          <span>Order Queue</span>
        </Link>
        <Link
          href="/admin/inventory"
          className={
            isInventory ? 'pill-tab pill-tab-active' : 'pill-tab btn-white'
          }
        >
          <Boxes size={16} />
          <span>Inventory &amp; Catalogues</span>
        </Link>
      </nav>
    </div>
  );
}
