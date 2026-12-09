'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink, Truck, XCircle } from 'lucide-react';
import {
  OrderStatusChip,
  OrderStatusTimeline,
  PaymentStatusChip,
} from '@/components/OrderStatusTracker';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import { formatShortDesignCode } from '@/components/SelectionConfiguratorPanel';
import type { AdminOrderDetail } from '@/lib/admin-queries';
import { fetchWithAuth } from '@/lib/client-fetch';
import { formatPeso } from '@/lib/queries';
import styles from './Admin.module.css';

function formatManila(iso: string | null): string {
  if (!iso) return '—';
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

export function AdminOrderDetailClient({
  initialOrder,
}: {
  initialOrder: AdminOrderDetail;
}) {
  const router = useRouter();

  // Stores order details, shipping/tracking form inputs, and save feedback
  const [order, setOrder] = useState<AdminOrderDetail>(initialOrder);
  const [shippingFeeInput, setShippingFeeInput] = useState(
    String(Number(initialOrder.shipment?.shipping_fee ?? 0))
  );
  const [trackingCode, setTrackingCode] = useState(
    initialOrder.shipment?.tracking_code ?? ''
  );
  const [trackingUrl, setTrackingUrl] = useState(
    initialOrder.shipment?.tracking_url ?? ''
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState('');

  const itemsSubtotal = order.items.reduce(
    (sum, item) => sum + Number(item.subtotal),
    0
  );
  const canQuoteShipping =
    order.order_status === 'Awaiting Shipping Fee' ||
    order.order_status === 'Pending Payment';
  const canCancel =
    order.order_status === 'Awaiting Shipping Fee' ||
    order.order_status === 'Pending Payment' ||
    order.order_status === 'Queued';

  // Helper to send order status/quote/payment updates to PATCH /api/admin/orders/[id]
  async function patchOrder(
    actionKey: string,
    payload: Record<string, unknown>,
    successLabel: string
  ): Promise<boolean> {
    setSavedMessage('');
    setBusyAction(actionKey);

    try {
      const res = await fetchWithAuth(`/api/admin/orders/${order.order_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        emailSent?: boolean;
      };

      if (!res.ok || !json.ok) {
        alert(json.error || 'Action failed.');
        return false;
      }

      setSavedMessage(
        json.emailSent
          ? `${successLabel} Customer email update sent.`
          : successLabel
      );
      router.refresh();
      return true;
    } catch (err) {
      console.error('Admin order update error:', err);
      alert('Network error updating order.');
      return false;
    } finally {
      setBusyAction(null);
    }
  }

  // Step 2: Saves courier shipping fee quote and moves order to Pending Payment
  async function handleQuoteShipping(e: React.FormEvent) {
    e.preventDefault();
    const fee = Number(shippingFeeInput);
    if (Number.isNaN(fee) || fee < 0) {
      alert('Shipping fee must be ₱0 or greater.');
      return;
    }

    const ok = await patchOrder(
      'quote_shipping',
      { action: 'quote_shipping', shipping_fee: fee },
      `Shipping fee quoted (${formatPeso(fee)}).`
    );
    if (!ok) return;

    const newTotal = Math.max(0, itemsSubtotal - order.discount_amount + fee);
    setOrder((prev) => ({
      ...prev,
      order_status: 'Pending Payment',
      total_amount: newTotal,
      payment_due_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      shipment: prev.shipment ? { ...prev.shipment, shipping_fee: fee } : null,
    }));
  }

  // Step 3: Marks a submitted payment reference as Paid or Failed
  async function handleVerifyPayment(
    paymentId: number,
    decision: 'Paid' | 'Failed'
  ) {
    const ok = await patchOrder(
      `verify_${paymentId}`,
      { action: 'verify_payment', payment_id: paymentId, decision },
      decision === 'Paid'
        ? 'Payment verified as Paid. Order moved to Queued.'
        : 'Payment marked as Failed.'
    );
    if (!ok) return;

    setOrder((prev) => ({
      ...prev,
      order_status:
        decision === 'Paid' && prev.order_status === 'Pending Payment'
          ? 'Queued'
          : prev.order_status,
      payments: prev.payments.map((p) =>
        p.payment_id === paymentId
          ? {
              ...p,
              payment_status: decision,
              paid_at: decision === 'Paid' ? new Date().toISOString() : null,
            }
          : p
      ),
    }));
  }

  // Step 4: Advances fulfillment status (In Production, Ready, Shipped, Completed)
  async function handleAdvanceStatus(
    nextStatus: 'In Production' | 'Ready' | 'Shipped' | 'Completed'
  ) {
    const isReopeningShipped =
      order.order_status === 'Completed' && nextStatus === 'Shipped';

    if (
      nextStatus === 'Shipped' &&
      !isReopeningShipped &&
      !trackingCode.trim() &&
      !trackingUrl.trim()
    ) {
      alert(
        'Enter at least a Tracking Code or Tracking URL before marking Shipped.'
      );
      return;
    }

    const ok = await patchOrder(
      'advance_status',
      {
        action: 'advance_status',
        next_status: nextStatus,
        ...(nextStatus === 'Shipped' && !isReopeningShipped
          ? {
              tracking_code: trackingCode.trim() || null,
              tracking_url: trackingUrl.trim() || null,
            }
          : {}),
      },
      isReopeningShipped
        ? 'Order reverted to Shipped.'
        : `Order advanced to ${nextStatus}.`
    );
    if (!ok) return;

    setOrder((prev) => ({
      ...prev,
      order_status: nextStatus,
      shipment:
        nextStatus === 'Shipped' && !isReopeningShipped && prev.shipment
          ? {
              ...prev.shipment,
              tracking_code: trackingCode.trim() || null,
              tracking_url: trackingUrl.trim() || null,
              shipped_at: new Date().toISOString(),
            }
          : prev.shipment,
    }));
  }

  // Cancels order and restores deducted blank stock
  async function handleCancelOrder() {
    if (
      !window.confirm(
        'Cancel this order and restore all reserved blank material stock?'
      )
    ) {
      return;
    }

    const ok = await patchOrder(
      'cancel_order',
      { action: 'cancel_order' },
      'Order cancelled and blank material stock restored.'
    );
    if (!ok) return;
    setOrder((prev) => ({ ...prev, order_status: 'Cancelled' }));
  }

  return (
    <div className={styles.stack}>
      <div className={styles.rowBetween}>
        <Link href="/admin" className="btn btn-white btn-sm">
          ← Back to Order Queue
        </Link>
        <OrderStatusChip status={order.order_status} />
      </div>

      {savedMessage ? <p className="saved-note">{savedMessage}</p> : null}

      <div className={styles.detailGrid}>
        {/* Left: Workflow Steps */}
        <div className={styles.stack}>
          {/* Summary & Status Timeline */}
          <div className="card card-padded form-stack">
            <div
              className={styles.rowBetween}
              style={{ alignItems: 'flex-start' }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <h2 style={{ fontSize: 24, fontWeight: 700 }}>
                    {order.order_number}
                  </h2>
                  <OrderStatusChip status={order.order_status} />
                </div>
                <p style={{ marginTop: 4, fontSize: 13, color: '#475569' }}>
                  Placed {formatManila(order.created_at)}
                  {order.payment_due_at
                    ? ` • Payment Due ${formatManila(order.payment_due_at)}`
                    : ''}
                </p>
              </div>
              <div>
                <p style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>
                  Order Total
                </p>
                <p
                  style={{
                    fontFamily: 'var(--font-title)',
                    fontSize: 24,
                    fontWeight: 700,
                  }}
                >
                  {formatPeso(order.total_amount)}
                </p>
              </div>
            </div>

            <OrderStatusTimeline
              status={order.order_status}
              audience="admin"
            />
          </div>

          {/* Step 2: Quote Shipping */}
          <form
            onSubmit={handleQuoteShipping}
            className="card card-padded form-stack"
          >
            <div className={styles.rowBetween}>
              <div>
                <span className="badge badge-blue">
                  Step 2 • Quote Shipping
                </span>
                <h3 style={{ marginTop: 8, fontSize: 18, fontWeight: 700 }}>
                  Courier: {order.shipment?.courier ?? '—'}
                </h3>
              </div>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--gray-text)',
                }}
              >
                Items: {formatPeso(itemsSubtotal)}
              </span>
            </div>

            <div className="card-cream" style={{ padding: 12, fontSize: 12 }}>
              <div
                className={styles.rowBetween}
                style={{
                  marginBottom: order.activeQrCodes.length > 0 ? 8 : 0,
                }}
              >
                <span style={{ fontWeight: 700 }}>
                  Store Payment QR Codes ({order.activeQrCodes.length} active)
                </span>
                <Link href="/admin#payment-qrs" className="text-link">
                  Manage QR codes →
                </Link>
              </div>
              {order.activeQrCodes.length === 0 ? (
                <p className="muted-text" style={{ marginTop: 4 }}>
                  No active payment QR codes yet. Upload your GCash / Bank QR in{' '}
                  <Link
                    href="/admin#payment-qrs"
                    style={{ textDecoration: 'underline', fontWeight: 600 }}
                  >
                    Store Payment QR Codes
                  </Link>{' '}
                  so customers see it automatically.
                </p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {order.activeQrCodes.map((qr) => (
                    <div
                      key={qr.qr_id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 10px',
                        borderRadius: 10,
                        border: '1px solid var(--border-light)',
                        background: 'var(--white)',
                      }}
                    >
                      <SafeBrandImage
                        src={qr.qr_image_url}
                        alt={qr.label}
                        label={qr.payment_method}
                        className={styles.selThumb}
                        imgClassName={styles.thumbPad}
                        sizes="48px"
                      />
                      <div>
                        <p style={{ fontWeight: 700 }}>{qr.label}</p>
                        <p className="muted-text">{qr.payment_method}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.inlineFormRow}>
              <div style={{ flex: 1 }}>
                <label htmlFor="admin-shipping-fee" className="form-label">
                  Shipping Fee (₱)
                </label>
                <input
                  id="admin-shipping-fee"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  disabled={!canQuoteShipping || busyAction !== null}
                  value={shippingFeeInput}
                  onChange={(e) => setShippingFeeInput(e.target.value)}
                  className="form-input"
                />
              </div>
              <button
                type="submit"
                disabled={!canQuoteShipping || busyAction !== null}
                className="btn btn-pink btn-sm"
                style={{ height: 42, padding: '0 22px' }}
              >
                {busyAction === 'quote_shipping'
                  ? 'Saving...'
                  : 'Quote & Request Payment →'}
              </button>
            </div>
          </form>

          {/* Step 3: Verify Payment */}
          <div className="card card-padded form-stack">
            <div>
              <span className="badge badge-pink">Step 3 • Verify Payment</span>
              <h3 style={{ marginTop: 8, fontSize: 18, fontWeight: 700 }}>
                Submitted GCash / Bank Transfer References
              </h3>
            </div>

            {order.payments.length === 0 ? (
              <p
                className="card-cream"
                style={{
                  padding: 16,
                  fontSize: 12,
                  color: 'var(--gray-text)',
                }}
              >
                No payment reference submitted by the customer yet.
              </p>
            ) : (
              <ul style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {order.payments.map((pay) => (
                  <li key={pay.payment_id} className={styles.paymentListCard}>
                    <div
                      style={{
                        fontSize: 12,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                      }}
                    >
                      <p
                        style={{
                          fontFamily: 'var(--font-title)',
                          fontSize: 14,
                          fontWeight: 700,
                        }}
                      >
                        {pay.payment_method} •{' '}
                        {formatPeso(Number(pay.amount_paid))}
                      </p>
                      <p>
                        Ref:{' '}
                        <code
                          className="code-text"
                          style={{
                            backgroundColor: 'var(--white)',
                            padding: '2px 6px',
                            borderRadius: 4,
                          }}
                        >
                          {pay.reference_number}
                        </code>
                      </p>
                      <p
                        style={{
                          color: 'var(--gray-text)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          flexWrap: 'wrap',
                          marginTop: 2,
                        }}
                      >
                        <span>Status:</span>
                        <PaymentStatusChip status={pay.payment_status} />
                        {pay.paid_at ? (
                          <span>• Verified {formatManila(pay.paid_at)}</span>
                        ) : null}
                      </p>
                      {pay.receipt_image_url ? (
                        <div
                          style={{
                            marginTop: 6,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <a
                            href={pay.receipt_image_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-block',
                              border: '1px solid var(--black)',
                              borderRadius: 8,
                              overflow: 'hidden',
                              backgroundColor: 'var(--white)',
                            }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={pay.receipt_image_url}
                              alt={`Receipt for ${pay.reference_number}`}
                              style={{
                                width: 64,
                                height: 64,
                                objectFit: 'cover',
                                display: 'block',
                              }}
                            />
                          </a>
                          <a
                            href={pay.receipt_image_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              fontWeight: 700,
                              textDecoration: 'underline',
                              color: 'var(--black)',
                            }}
                          >
                            View Full Receipt ↗
                          </a>
                        </div>
                      ) : (
                        <p className="muted-text" style={{ marginTop: 4 }}>
                          No receipt image attached.
                        </p>
                      )}
                    </div>

                    {pay.payment_status === 'Pending' ? (
                      <div className="btn-row" style={{ gap: 8 }}>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() =>
                            handleVerifyPayment(pay.payment_id, 'Paid')
                          }
                          className="btn btn-blue btn-sm"
                        >
                          Mark Paid (→ Queued)
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() =>
                            handleVerifyPayment(pay.payment_id, 'Failed')
                          }
                          className="btn btn-white btn-sm"
                        >
                          Mark Failed
                        </button>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Step 4: Production & Dispatch */}
          <div className="card card-padded form-stack">
            <div>
              <span className="badge badge-blue">
                Step 4 • Production &amp; Dispatch
              </span>
              <h3 style={{ marginTop: 8, fontSize: 18, fontWeight: 700 }}>
                Fulfillment Controls
              </h3>
            </div>

            {order.order_status === 'Queued' ? (
              <div>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleAdvanceStatus('In Production')}
                  className="btn btn-pink"
                >
                  Start Production (Queued → In Production) →
                </button>
              </div>
            ) : null}

            {order.order_status === 'In Production' ? (
              <div>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleAdvanceStatus('Ready')}
                  className="btn btn-pink"
                >
                  Finish Packing (In Production → Ready) →
                </button>
              </div>
            ) : null}

            {order.order_status === 'Ready' ? (
              <div className="card-cream form-stack" style={{ padding: 16 }}>
                <p style={{ fontSize: 12, fontWeight: 600 }}>
                  Enter at least a Tracking Code or a Tracking URL to mark
                  Shipped:
                </p>
                <div className={styles.twoCol}>
                  <div>
                    <label htmlFor="admin-tracking-code" className="form-label">
                      Tracking Code / AWB
                    </label>
                    <input
                      id="admin-tracking-code"
                      type="text"
                      value={trackingCode}
                      onChange={(e) => setTrackingCode(e.target.value)}
                      placeholder="e.g. JNT-90881234"
                      className="form-input form-input-white"
                      style={{ height: 40 }}
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-tracking-url" className="form-label">
                      Tracking URL
                    </label>
                    <input
                      id="admin-tracking-url"
                      type="url"
                      value={trackingUrl}
                      onChange={(e) => setTrackingUrl(e.target.value)}
                      placeholder="https://www.jtexpress.ph/..."
                      className="form-input form-input-white"
                      style={{ height: 40 }}
                    />
                  </div>
                </div>
                <div>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleAdvanceStatus('Shipped')}
                    className="btn btn-pink btn-sm"
                  >
                    <Truck size={16} />
                    <span>Dispatch &amp; Mark Shipped →</span>
                  </button>
                </div>
              </div>
            ) : null}

            {order.order_status === 'Shipped' ? (
              <div className={styles.stack} style={{ gap: 12 }}>
                <div
                  className="card"
                  style={{
                    backgroundColor: 'rgba(173, 208, 228, 0.45)',
                    padding: 16,
                    fontSize: 12,
                  }}
                >
                  <p style={{ fontWeight: 700 }}>
                    Shipped at {formatManila(order.shipment?.shipped_at ?? null)}
                  </p>
                  {order.shipment?.tracking_code ? (
                    <p style={{ marginTop: 4 }}>
                      Tracking Code:{' '}
                      <code
                        className="code-text"
                        style={{
                          backgroundColor: 'var(--white)',
                          padding: '2px 6px',
                          borderRadius: 4,
                        }}
                      >
                        {order.shipment.tracking_code}
                      </code>
                    </p>
                  ) : null}
                  {order.shipment?.tracking_url ? (
                    <a
                      href={order.shipment.tracking_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-link"
                      style={{
                        marginTop: 8,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 12,
                      }}
                    >
                      <span>Open Courier Tracking</span>
                      <ExternalLink size={12} />
                    </a>
                  ) : null}
                </div>
                <div>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleAdvanceStatus('Completed')}
                    className="btn btn-pink btn-sm"
                  >
                    Mark Completed →
                  </button>
                </div>
              </div>
            ) : null}

            {order.order_status === 'Completed' ? (
              <div className={styles.rowBetween}>
                <p style={{ fontSize: 14, fontWeight: 600 }}>
                  Order completed.
                </p>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleAdvanceStatus('Shipped')}
                  className="btn btn-white btn-sm"
                >
                  Revert to Shipped
                </button>
              </div>
            ) : null}

            {order.order_status === 'Cancelled' ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 14,
                  fontWeight: 700,
                }}
              >
                <XCircle size={16} />
                <span>Order cancelled and blank stock restored.</span>
              </div>
            ) : null}

            {order.order_status === 'Awaiting Shipping Fee' ||
            order.order_status === 'Pending Payment' ? (
              <p className="muted-text" style={{ fontSize: 12 }}>
                Production actions unlock after payment is verified (status:{' '}
                <strong>Queued</strong>).
              </p>
            ) : null}
          </div>

          {/* Cancel Order */}
          {canCancel ? (
            <div className="card-cream card-padded">
              <div className={styles.rowBetween}>
                <div>
                  <p
                    style={{
                      fontFamily: 'var(--font-title)',
                      fontSize: 14,
                      fontWeight: 700,
                    }}
                  >
                    Cancel &amp; Restock Blanks
                  </p>
                  <p className="muted-text" style={{ fontSize: 12 }}>
                    Allowed before In Production. Restores all deducted blank
                    stock.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleCancelOrder}
                  className="btn btn-white btn-sm"
                >
                  {busyAction === 'cancel_order'
                    ? 'Cancelling...'
                    : 'Cancel Order'}
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Right: Customer, Delivery & Items */}
        <div className={styles.stack}>
          <div className="card card-padded form-stack" style={{ gap: 12 }}>
            <h3 className="eyebrow" style={{ color: 'var(--black)' }}>
              Customer &amp; Delivery
            </h3>
            {order.shipment ? (
              <div
                style={{
                  fontSize: 14,
                  color: 'var(--gray-text)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <p style={{ fontWeight: 700, color: 'var(--black)' }}>
                  {order.shipment.recipient_name} •{' '}
                  {order.shipment.recipient_phone}
                </p>
                <p style={{ fontSize: 12 }}>{order.customer?.email}</p>
                <p style={{ paddingTop: 4, color: 'var(--black)' }}>
                  {order.shipment.shipping_address}
                </p>
                {order.shipment.map_pin_or_notes ? (
                  <p
                    className="card-cream"
                    style={{ padding: 10, fontSize: 12, color: 'var(--black)' }}
                  >
                    <strong>Notes:</strong> {order.shipment.map_pin_or_notes}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="card card-padded form-stack" style={{ gap: 12 }}>
            <h3 className="eyebrow" style={{ color: 'var(--black)' }}>
              Order Items ({order.items.length})
            </h3>
            <ul>
              {order.items.map((item) => (
                <li
                  key={item.order_item_id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '12px 0',
                    borderBottom: '1px solid var(--border-light)',
                    fontSize: 14,
                  }}
                >
                  <div>
                    <p
                      style={{
                        fontFamily: 'var(--font-title)',
                        fontWeight: 700,
                      }}
                    >
                      {formatShortDesignCode(item.front_design_code)} •{' '}
                      {item.merch_name} × {item.quantity}
                    </p>
                    <p style={{ fontSize: 12, color: 'var(--gray-text)' }}>
                      {item.requires_size_color
                        ? `${item.size} / ${item.color}`
                        : 'Standard'}
                      {item.back_design_code
                        ? ` • Back: ${formatShortDesignCode(item.back_design_code)}`
                        : ''}
                    </p>
                  </div>
                  <strong>{formatPeso(item.subtotal)}</strong>
                </li>
              ))}
            </ul>
            <div
              style={{
                paddingTop: 4,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                fontSize: 12,
              }}
            >
              <div
                className={styles.rowBetween}
                style={{ color: 'var(--gray-text)' }}
              >
                <span>Items Subtotal</span>
                <strong style={{ color: 'var(--black)' }}>
                  {formatPeso(itemsSubtotal)}
                </strong>
              </div>
              <div
                className={styles.rowBetween}
                style={{ color: 'var(--gray-text)' }}
              >
                <span>Shipping Fee</span>
                <strong style={{ color: 'var(--black)' }}>
                  {formatPeso(Number(order.shipment?.shipping_fee ?? 0))}
                </strong>
              </div>
              <div
                className={styles.rowBetween}
                style={{
                  paddingTop: 4,
                  fontFamily: 'var(--font-title)',
                  fontSize: 16,
                  fontWeight: 700,
                }}
              >
                <span>Total</span>
                <span>{formatPeso(order.total_amount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
