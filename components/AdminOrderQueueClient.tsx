'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import type { AdminOrderQueueData } from '@/lib/admin-queries';
import { formatPeso } from '@/lib/queries';
import { joinClasses } from '@/lib/utils';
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
    <div className={styles.stackLg}>
      {/* Summary KPI Cards */}
      <div className={styles.kpiGrid}>
        <div className={joinClasses(styles.kpiCard, styles.kpiCream)}>
          <p className="eyebrow">Awaiting Shipping Fee</p>
          <p className={styles.kpiNum}>{data.kpis.awaitingShippingFee}</p>
          <p className="muted-text" style={{ marginTop: 4, fontSize: 12 }}>
            Needs courier quote
          </p>
        </div>

        <div className={joinClasses(styles.kpiCard, styles.kpiPink)}>
          <p className="eyebrow" style={{ color: 'var(--black)' }}>
            Pending Payment Verification
          </p>
          <p className={styles.kpiNum}>
            {data.kpis.pendingPaymentVerification}
          </p>
          <p style={{ marginTop: 4, fontSize: 12 }}>
            {data.kpis.pendingPaymentTotal} total awaiting payment
          </p>
        </div>

        <div className={joinClasses(styles.kpiCard, styles.kpiBlue)}>
          <p className="eyebrow" style={{ color: 'var(--black)' }}>
            In Production
          </p>
          <p className={styles.kpiNum}>{data.kpis.inProduction}</p>
          <p style={{ marginTop: 4, fontSize: 12 }}>Active print queue</p>
        </div>

        <Link
          href="/admin/inventory"
          className={joinClasses(styles.kpiCard, styles.kpiWhite)}
        >
          <p className="eyebrow">Low-Stock Blanks (≤10)</p>
          <p className={styles.kpiNum}>{data.kpis.lowStockBlanks}</p>
          <p className="text-link" style={{ marginTop: 4, fontSize: 12 }}>
            Manage blanks →
          </p>
        </Link>
      </div>

      {/* Filter Pills + Search */}
      <div className="card card-padded form-stack" style={{ padding: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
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
                className={joinClasses(
                  'pill-tab',
                  active && 'pill-tab-active'
                )}
                style={{ padding: '5px 12px', fontSize: 12 }}
              >
                <span>{st}</span>
                <span
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.8)',
                    borderRadius: 9999,
                    padding: '1px 6px',
                    fontSize: 10,
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="search-box" style={{ maxWidth: 384 }}>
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
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.order_id}>
                    <td>
                      <p style={{ fontFamily: 'var(--font-title)', fontWeight: 700 }}>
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
                        <p className="code-text" style={{ fontSize: 11, color: 'var(--gray-text)' }}>
                          {order.tracking_code}
                        </p>
                      ) : null}
                    </td>
                    <td style={{ fontWeight: 600 }}>{order.item_count}</td>
                    <td style={{ fontFamily: 'var(--font-title)', fontWeight: 700 }}>
                      {formatPeso(order.total_amount)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                        <span
                          className={joinClasses(
                            'badge',
                            order.order_status === 'Pending Payment' ||
                              order.order_status === 'Cancelled'
                              ? 'badge-pink'
                              : 'badge-blue'
                          )}
                        >
                          {order.order_status}
                        </span>
                        {order.pending_payment_verifications > 0 ? (
                          <span className="badge badge-pink" style={{ fontSize: 10 }}>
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
    </div>
  );
}
