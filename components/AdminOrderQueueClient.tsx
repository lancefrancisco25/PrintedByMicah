'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import type { AdminOrderQueueData } from '@/lib/admin-queries';
import { formatPeso } from '@/lib/queries';
import type { OrderStatus } from '@/types/database';
import { cn } from 'cn';

const STATUS_FILTERS: ('All' | OrderStatus)[] = [
  'All',
  'Awaiting Shipping Fee',
  'Pending Payment',
  'Queued',
  'In Production',
  'Ready',
  'Shipped',
  'Completed',
  'Cancelled',
];

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-PH', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Manila',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminOrderQueueClient({
  data,
}: {
  data: AdminOrderQueueData;
}) {
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.orders.filter((o) => {
      if (statusFilter !== 'All' && o.order_status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_email.toLowerCase().includes(q) ||
        o.courier.toLowerCase().includes(q) ||
        (o.tracking_code?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [data.orders, statusFilter, searchQuery]);

  return (
    <div className="space-y-8">
      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-black bg-[#FFF9F3] p-5">
          <p className="font-heading text-xs font-bold tracking-wider text-[#3F3F46] uppercase">
            Awaiting Shipping Fee
          </p>
          <p className="mt-2 font-heading text-4xl font-bold text-black">
            {data.kpis.awaitingShippingFee}
          </p>
          <p className="mt-1 text-xs text-[#3F3F46]">Needs courier quote</p>
        </div>

        <div className="rounded-2xl border border-black bg-[#FA98A5]/65 p-5">
          <p className="font-heading text-xs font-bold tracking-wider text-black uppercase">
            Pending Payment Verification
          </p>
          <p className="mt-2 font-heading text-4xl font-bold text-black">
            {data.kpis.pendingPaymentVerification}
          </p>
          <p className="mt-1 text-xs text-black">
            {data.kpis.pendingPaymentTotal} total awaiting payment
          </p>
        </div>

        <div className="rounded-2xl border border-black bg-[#ADD0E4]/65 p-5">
          <p className="font-heading text-xs font-bold tracking-wider text-black uppercase">
            In Production
          </p>
          <p className="mt-2 font-heading text-4xl font-bold text-black">
            {data.kpis.inProduction}
          </p>
          <p className="mt-1 text-xs text-black">Active print queue</p>
        </div>

        <Link
          href="/admin/inventory"
          className="rounded-2xl border border-black bg-white p-5 transition-colors hover:bg-[#FFF9F3]"
        >
          <p className="font-heading text-xs font-bold tracking-wider text-[#3F3F46] uppercase">
            Low-Stock Blanks (≤10)
          </p>
          <p className="mt-2 font-heading text-4xl font-bold text-black">
            {data.kpis.lowStockBlanks}
          </p>
          <p className="mt-1 font-heading text-xs font-bold text-black underline underline-offset-2">
            Manage blanks →
          </p>
        </Link>
      </div>

      {/* Filter Pills + Search */}
      <div className="flex flex-col gap-4 rounded-2xl border border-black bg-white p-4">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((st) => {
            const count =
              st === 'All'
                ? data.orders.length
                : data.orders.filter((o) => o.order_status === st).length;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border border-black px-3 py-1 font-heading text-xs font-bold text-black transition-colors',
                  active
                    ? 'bg-[#FA98A5]'
                    : 'bg-[#FFF9F3] hover:bg-[#ADD0E4]/45'
                )}
              >
                <span>{st}</span>
                <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#3F3F46]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order #, customer, courier, or tracking..."
            aria-label="Search orders"
            className="h-10 w-full rounded-full border border-black bg-[#FFF9F3] pr-9 pl-10 text-sm text-black placeholder:text-[#3F3F46]/60 focus:bg-white focus:outline-2 focus:outline-black"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-black hover:bg-black/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Orders Table */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-black bg-white p-12 text-center">
          <h2 className="font-heading text-xl font-bold text-black">
            No orders match this filter
          </h2>
          <p className="mt-1 text-sm text-[#3F3F46]">
            Orders placed by customers will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-black bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black bg-[#FFF9F3] font-heading text-xs font-bold tracking-wider text-black uppercase">
                <tr>
                  <th className="px-4 py-3.5">Order</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Courier</th>
                  <th className="px-4 py-3.5">Items</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/15">
                {filteredOrders.map((order) => (
                  <tr
                    key={order.order_id}
                    className="transition-colors hover:bg-[#FFF9F3]"
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-heading font-bold text-black">
                        {order.order_number}
                      </p>
                      <p className="text-xs text-[#3F3F46]">
                        {formatShortDate(order.created_at)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-black">
                        {order.customer_name}
                      </p>
                      <p className="text-xs text-[#3F3F46]">
                        {order.customer_email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-black">
                      <p>{order.courier}</p>
                      {order.tracking_code ? (
                        <p className="font-mono text-[11px] text-[#3F3F46]">
                          {order.tracking_code}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-black">
                      {order.item_count}
                    </td>
                    <td className="px-4 py-3.5 font-heading font-bold text-black">
                      {formatPeso(order.total_amount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={cn(
                            'rounded-full border border-black px-2.5 py-0.5 font-heading text-[11px] font-bold text-black',
                            order.order_status === 'Pending Payment'
                              ? 'bg-[#FA98A5]'
                              : order.order_status === 'Cancelled'
                                ? 'bg-[#FA98A5]/50'
                                : 'bg-[#ADD0E4]'
                          )}
                        >
                          {order.order_status}
                        </span>
                        {order.pending_payment_verifications > 0 ? (
                          <span className="rounded-full border border-black bg-[#FA98A5] px-2 py-0.5 text-[10px] font-bold text-black">
                            Verify Ref ({order.pending_payment_verifications})
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/admin/orders/${order.order_id}`}
                        className="inline-flex items-center rounded-full border border-black bg-[#FA98A5] px-3.5 py-1.5 font-heading text-xs font-bold text-black hover:bg-[#FA98A5]/80"
                      >
                        Manage →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
