'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { AdminPaymentQrManager } from '@/components/AdminPaymentQrManager';
import {
  OrderStatusChip,
  StatusFilterPill,
} from '@/components/OrderStatusTracker';
import type { AdminOrderQueueData } from '@/lib/admin-queries';
import { formatPeso } from '@/lib/queries';
import type { OrderStatus } from '@/types/database';
import styles from './Admin.module.css';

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
  // Stores selected status filter pill and search query
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter orders directly by chosen status and search text
  const q = searchQuery.trim().toLowerCase();
  const filteredOrders = data.orders.filter((o) => {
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

  return (
    <div className={styles.stackLg}>
      {/* Summary KPI Cards */}
      <div className={styles.kpiGrid}>
        <button
          type="button"
          onClick={() => setStatusFilter('Awaiting Shipping Fee')}
          className={`${styles.kpiCard} ${styles.kpiAmber}`}
        >
          <p className="eyebrow" style={{ color: 'inherit' }}>
            Awaiting Shipping Fee
          </p>
          <p className={styles.kpiNum} style={{ color: 'inherit' }}>
            {data.kpis.awaitingShippingFee}
          </p>
          <p style={{ marginTop: 4, fontSize: 12, fontWeight: 600 }}>
            Needs courier quote →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('Pending Payment')}
          className={`${styles.kpiCard} ${styles.kpiRose}`}
        >
          <p className="eyebrow" style={{ color: 'inherit' }}>
            Pending Payment Verification
          </p>
          <p className={styles.kpiNum} style={{ color: 'inherit' }}>
            {data.kpis.pendingPaymentVerification}
          </p>
          <p style={{ marginTop: 4, fontSize: 12, fontWeight: 600 }}>
            {data.kpis.pendingPaymentTotal} total awaiting payment →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('In Production')}
          className={`${styles.kpiCard} ${styles.kpiPurple}`}
        >
          <p className="eyebrow" style={{ color: 'inherit' }}>
            In Production
          </p>
          <p className={styles.kpiNum} style={{ color: 'inherit' }}>
            {data.kpis.inProduction}
          </p>
          <p style={{ marginTop: 4, fontSize: 12, fontWeight: 600 }}>
            Active print queue →
          </p>
        </button>

        <Link
          href="/admin/inventory"
          className={`${styles.kpiCard} ${styles.kpiWhite}`}
        >
          <p className="eyebrow">Low-Stock Blanks (≤10)</p>
          <p className={styles.kpiNum}>{data.kpis.lowStockBlanks}</p>
          <p className="text-link" style={{ marginTop: 4, fontSize: 12 }}>
            Manage blanks →
          </p>
        </Link>
      </div>

      {/* Filter Pills + Search */}
      <div
        className="card card-padded form-stack"
        style={{ padding: 16, borderColor: '#cbd5e1' }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {STATUS_FILTERS.map((st) => {
            const count =
              st === 'All'
                ? data.orders.length
                : data.orders.filter((o) => o.order_status === st).length;
            return (
              <StatusFilterPill
                key={st}
                label={st}
                count={count}
                active={statusFilter === st}
                status={st === 'All' ? undefined : st}
                onClick={() => setStatusFilter(st)}
              />
            );
          })}
        </div>

        <div className="search-box" style={{ maxWidth: 440, width: '100%' }}>
          <Search className="search-icon" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order #, customer, courier, or tracking..."
            aria-label="Search orders"
            className="search-input"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="search-clear"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>
      </div>

      {/* Orders Table */}
      {filteredOrders.length === 0 ? (
        <div className="card card-center">
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>
            No orders match this filter
          </h2>
          <p className="muted-text" style={{ marginTop: 4 }}>
            Orders placed by customers will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Courier</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Order</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.order_id}>
                    <td>
                      <p
                        style={{
                          fontFamily: 'var(--font-title)',
                          fontWeight: 700,
                        }}
                      >
                        {order.order_number}
                      </p>
                      <p style={{ fontSize: 12, color: 'var(--gray-text)' }}>
                        {formatShortDate(order.created_at)}
                      </p>
                    </td>
                    <td>
                      <p style={{ fontWeight: 600 }}>{order.customer_name}</p>
                      <p style={{ fontSize: 12, color: 'var(--gray-text)' }}>
                        {order.customer_email}
                      </p>
                    </td>
                    <td style={{ fontSize: 12, fontWeight: 500 }}>
                      <p>{order.courier}</p>
                      {order.tracking_code ? (
                        <p
                          className="code-text"
                          style={{ fontSize: 11, color: 'var(--gray-text)' }}
                        >
                          {order.tracking_code}
                        </p>
                      ) : null}
                    </td>
                    <td style={{ fontWeight: 600 }}>{order.item_count}</td>
                    <td
                      style={{
                        fontFamily: 'var(--font-title)',
                        fontWeight: 700,
                      }}
                    >
                      {formatPeso(order.total_amount)}
                    </td>
                    <td>
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          gap: 4,
                        }}
                      >
                        <OrderStatusChip status={order.order_status} small />
                        {order.pending_payment_verifications > 0 ? (
                          <span
                            className="badge badge-pink"
                            style={{ fontSize: 10 }}
                          >
                            Verify Ref ({order.pending_payment_verifications})
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link
                        href={`/admin/orders/${order.order_id}`}
                        className="btn btn-pink btn-sm"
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

      <AdminPaymentQrManager initialQrCodes={data.paymentQrCodes} />
    </div>
  );
}
