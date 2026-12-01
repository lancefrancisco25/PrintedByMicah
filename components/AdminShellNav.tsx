'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Boxes, ClipboardList } from 'lucide-react';
import { cn } from 'cn';

export function AdminShellNav({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();
  const isOrders = pathname === '/admin' || pathname.startsWith('/admin/orders');
  const isInventory = pathname.startsWith('/admin/inventory');

  return (
    <div className="mb-8 flex flex-col justify-between gap-4 border-b border-black pb-6 sm:flex-row sm:items-end">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-black bg-[#FA98A5] px-3 py-0.5 font-heading text-xs font-bold text-black uppercase">
            Studio Admin
          </span>
          <span className="text-xs font-medium text-[#3F3F46]">
            {adminEmail}
          </span>
        </div>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-black sm:text-4xl">
          PrintedByMicah Seller Portal
        </h1>
      </div>

      <nav
        aria-label="Admin sections"
        className="flex flex-wrap items-center gap-2"
      >
        <Link
          href="/admin"
          className={cn(
            'inline-flex items-center gap-2 rounded-full border border-black px-4 py-2 font-heading text-xs font-bold text-black transition-colors sm:text-sm',
            isOrders ? 'bg-[#FA98A5]' : 'bg-white hover:bg-[#FFF9F3]'
          )}
        >
          <ClipboardList className="h-4 w-4" />
          <span>Order Queue</span>
        </Link>
        <Link
          href="/admin/inventory"
          className={cn(
            'inline-flex items-center gap-2 rounded-full border border-black px-4 py-2 font-heading text-xs font-bold text-black transition-colors sm:text-sm',
            isInventory ? 'bg-[#FA98A5]' : 'bg-white hover:bg-[#FFF9F3]'
          )}
        >
          <Boxes className="h-4 w-4" />
          <span>Inventory &amp; Catalogues</span>
        </Link>
      </nav>
    </div>
  );
}
