'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Clock,
  Copy,
  ExternalLink,
  Settings,
  Truck,
  Upload,
} from 'lucide-react';
import {
  OrderStatusChip,
  OrderStatusTimeline,
  PaymentStatusChip,
} from '@/components/OrderStatusTracker';
import { ProfileSettingsPanel } from '@/components/ProfileSettingsPanel';
import { formatShortDesignCode } from '@/components/SelectionConfiguratorPanel';
import type { CustomerRow } from '@/lib/auth';
import { fetchWithAuth } from '@/lib/client-fetch';
import { formatPeso } from '@/lib/queries';
import {
  PAYMENT_METHODS,
  paymentSubmissionSchema,
} from '@/lib/validation';
import type { Database, OrderStatus } from '@/types/database';
import styles from './Orders.module.css';

type PaymentRow = Database['public']['Tables']['payments']['Row'];
type ShipmentRow = Database['public']['Tables']['shipments']['Row'];

export interface HydratedOrderItem {
  order_item_id: number;
  quantity: number;
  unit_price: number;
  back_design_fee: number;
  subtotal: number;
  merch_name: string;
  size: string;
  color: string;
  requires_size_color: boolean;
  front_design_code: string;
  front_design_name: string;
  back_design_code: string | null;
}

export interface HydratedOrder {
  order_id: number;
  order_number: string;
  order_status: OrderStatus;
  discount_amount: number;
  total_amount: number;
  payment_due_at: string | null;
  created_at: string;
  items: HydratedOrderItem[];
  shipment: ShipmentRow | null;
  payments: PaymentRow[];
}

export interface PublicPaymentQrCode {
  qr_id: number;
  label: string;
  payment_method: 'GCash' | 'Bank Transfer';
  qr_image_url: string;
}

// Formats an ISO timestamp in Manila local time
function formatManilaDate(iso: string | null): string {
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

// Form shown on Pending Payment orders to upload receipt and submit reference #
function PaymentSubmissionForm({
  order,
  paymentQrCodes,
  onSubmitted,
}: {
  order: HydratedOrder;
  paymentQrCodes: PublicPaymentQrCode[];
  onSubmitted: (payment: PaymentRow) => void;
}) {
  const receiptInputRef = useRef<HTMLInputElement>(null);

  // Payment input states
  const [method, setMethod] = useState<'GCash' | 'Bank Transfer'>('GCash');
  const [amountPaid, setAmountPaid] = useState(
    String(Number(order.total_amount).toFixed(2))
  );
  const [referenceNumber, setReferenceNumber] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Uploads the payment receipt image to Cloudinary via API
  async function handleReceiptChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingReceipt(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetchWithAuth(
        `/api/orders/${order.order_id}/receipt`,
        {
          method: 'POST',
          body: formData,
        }
      );
      const json = (await res.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.url) {
        alert(json.error || 'Could not upload receipt screenshot.');
        return;
      }

      setReceiptUrl(json.url);
    } catch (err) {
      console.error('Receipt upload error:', err);
      alert('Network error uploading receipt screenshot.');
    } finally {
      setUploadingReceipt(false);
    }
  }

  // Validates payment fields and saves the payment reference
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = paymentSubmissionSchema.safeParse({
      payment_method: method,
      amount_paid: Number(amountPaid),
      reference_number: referenceNumber,
      receipt_image_url: receiptUrl,
    });

    if (!parsed.success) {
      alert(parsed.error.issues[0]?.message || 'Invalid payment details.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetchWithAuth(`/api/orders/${order.order_id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        payment?: PaymentRow;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.payment) {
        alert(json.error || 'Failed to submit payment.');
        return;
      }

      setReferenceNumber('');
      setReceiptUrl('');
      onSubmitted(json.payment);
    } catch (err) {
      console.error('Submit payment error:', err);
      alert('Network error submitting payment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.paymentBox}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div>
          <span className="badge badge-pink">Ready to Pay</span>
          <h3 style={{ marginTop: 8, fontSize: 18, fontWeight: 700 }}>
            Send Payment &amp; Reference Number
          </h3>
        </div>
        <span className="badge badge-pink">
          <Clock size={14} />
          <span>
            {order.payment_due_at
              ? `Due ${formatManilaDate(order.payment_due_at)}`
              : '24h Payment Window'}
          </span>
        </span>
      </div>

      <div className={styles.twoCol}>
        <div className={styles.breakdownCard}>
          <p className="eyebrow" style={{ color: 'var(--black)' }}>
            Your Total
          </p>
          <div
            style={{
              marginTop: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              color: 'var(--gray-text)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Shipping ({order.shipment?.courier})</span>
              <strong style={{ color: 'var(--black)' }}>
                {formatPeso(Number(order.shipment?.shipping_fee ?? 0))}
              </strong>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: 4,
                borderTop: '1px solid var(--border-light)',
                fontFamily: 'var(--font-title)',
                fontSize: 14,
                fontWeight: 700,
                color: 'var(--black)',
              }}
            >
              <span>Total to Pay</span>
              <span>{formatPeso(Number(order.total_amount))}</span>
            </div>
          </div>
        </div>

        <div className={styles.channelCard}>
          <p className="eyebrow" style={{ color: 'var(--black)' }}>
            How to Pay
          </p>
          <p style={{ marginTop: 6, color: 'var(--black)' }}>
            Send the exact total to <strong>PrintedByMicah Studio</strong> via
            GCash or Bank Transfer, then enter your reference number below so we
            can start printing.
          </p>
          {paymentQrCodes.length > 0 ? (
            <div
              style={{
                marginTop: 12,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              {paymentQrCodes.map((qr) => (
                <div
                  key={qr.qr_id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 8,
                    borderRadius: 12,
                    border: '1px solid var(--black)',
                    backgroundColor: 'var(--white)',
                  }}
                >
                  <a
                    href={qr.qr_image_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'block', flexShrink: 0 }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qr.qr_image_url}
                      alt={qr.label}
                      style={{
                        width: 96,
                        height: 96,
                        objectFit: 'contain',
                        display: 'block',
                        borderRadius: 6,
                      }}
                    />
                  </a>
                  <div style={{ fontSize: 12 }}>
                    <p style={{ fontWeight: 700, color: 'var(--black)' }}>
                      {qr.label}
                    </p>
                    <p className="muted-text">{qr.payment_method}</p>
                    <a
                      href={qr.qr_image_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontWeight: 600,
                        textDecoration: 'underline',
                        color: 'var(--black)',
                      }}
                    >
                      Open QR ↗
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className={styles.threeCol}>
        <div>
          <label htmlFor={`pay-method-${order.order_id}`} className="form-label">
            Method
          </label>
          <select
            id={`pay-method-${order.order_id}`}
            value={method}
            onChange={(e) =>
              setMethod(e.target.value as 'GCash' | 'Bank Transfer')
            }
            className="form-select form-select-white"
            style={{ height: 40, fontWeight: 600 }}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`pay-amount-${order.order_id}`} className="form-label">
            Amount Paid (₱)
          </label>
          <input
            id={`pay-amount-${order.order_id}`}
            type="number"
            step="0.01"
            min="0.01"
            required
            value={amountPaid}
            onChange={(e) => setAmountPaid(e.target.value)}
            className="form-input form-input-white"
            style={{ height: 40 }}
          />
        </div>

        <div>
          <label htmlFor={`pay-ref-${order.order_id}`} className="form-label">
            Reference Number *
          </label>
          <input
            id={`pay-ref-${order.order_id}`}
            type="text"
            required
            minLength={4}
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
            placeholder="e.g. GCASH-90123456"
            className="form-input form-input-white"
            style={{ height: 40 }}
          />
        </div>
      </div>

      <div>
        <label htmlFor={`pay-receipt-${order.order_id}`} className="form-label">
          Payment Receipt Screenshot *
        </label>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <input
            ref={receiptInputRef}
            id={`pay-receipt-${order.order_id}`}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleReceiptChange}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            disabled={uploadingReceipt || submitting}
            onClick={() => receiptInputRef.current?.click()}
            className="btn btn-blue btn-sm"
            style={{ height: 40 }}
          >
            <Upload size={14} />
            <span>
              {uploadingReceipt
                ? 'Uploading Receipt...'
                : receiptUrl
                  ? 'Replace Receipt'
                  : 'Upload Receipt Screenshot'}
            </span>
          </button>
          {receiptUrl ? (
            <a
              href={receiptUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '4px 10px 4px 4px',
                borderRadius: 10,
                border: '1px solid var(--black)',
                backgroundColor: 'var(--white)',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={receiptUrl}
                alt="Uploaded receipt preview"
                style={{
                  width: 40,
                  height: 40,
                  objectFit: 'cover',
                  borderRadius: 6,
                  display: 'block',
                }}
              />
              <span>Receipt uploaded ✓</span>
            </a>
          ) : (
            <span className="muted-text" style={{ fontSize: 12 }}>
              PNG, JPG, or WebP (max 10 MB)
            </span>
          )}
        </div>
      </div>

      <div>
        <button
          type="submit"
          disabled={submitting || uploadingReceipt}
          className="btn btn-pink btn-sm"
        >
          {submitting ? 'Submitting...' : 'Submit Payment & Receipt →'}
        </button>
      </div>
    </form>
  );
}

export function OrdersClient({
  customer,
  initialOrders,
  paymentQrCodes,
  placedOrderNumber,
  notice,
}: {
  customer: CustomerRow;
  initialOrders: HydratedOrder[];
  paymentQrCodes: PublicPaymentQrCode[];
  placedOrderNumber: string | null;
  notice: string | null;
}) {
  const router = useRouter();

  // Stores customer orders and UI toggles
  const [orders, setOrders] = useState<HydratedOrder[]>(initialOrders);
  const [showProfile, setShowProfile] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Copies tracking code to clipboard and shows "Copied!" text
  async function handleCopyTracking(orderId: number, code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(orderId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  }

  // Cancels an unpaid order after confirming with the customer
  async function handleCancelOrder(orderId: number) {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;

    setBusyOrderId(orderId);
    try {
      const res = await fetchWithAuth(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };

      if (!res.ok || !json.ok) {
        alert(json.error || 'Could not cancel order.');
        return;
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.order_id === orderId ? { ...o, order_status: 'Cancelled' } : o
        )
      );
      router.refresh();
    } catch (err) {
      console.error('Cancel order error:', err);
      alert('Network error cancelling order.');
    } finally {
      setBusyOrderId(null);
    }
  }

  // Marks a shipped order as received/completed
  async function handleCompleteOrder(orderId: number) {
    if (!window.confirm('Have you received your parcel? Mark order completed?')) {
      return;
    }

    setBusyOrderId(orderId);
    try {
      const res = await fetchWithAuth(`/api/orders/${orderId}/complete`, {
        method: 'POST',
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };

      if (!res.ok || !json.ok) {
        alert(json.error || 'Could not mark order as completed.');
        return;
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.order_id === orderId ? { ...o, order_status: 'Completed' } : o
        )
      );
      router.refresh();
    } catch (err) {
      console.error('Complete order error:', err);
      alert('Network error completing order.');
    } finally {
      setBusyOrderId(null);
    }
  }

  // Appends a newly submitted payment row into the order card
  function handlePaymentSubmitted(orderId: number, payment: PaymentRow) {
    setOrders((prev) =>
      prev.map((o) =>
        o.order_id === orderId
          ? { ...o, payments: [...o.payments, payment] }
          : o
      )
    );
    router.refresh();
  }

  return (
    <div className={styles.pageStack}>
      {/* Page Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <p className="eyebrow">Signed in as {customer.full_name}</p>
          <h1 className="page-title">My Orders &amp; Tracking</h1>
        </div>

        <div className="btn-row" style={{ gap: 10 }}>
          <button
            type="button"
            onClick={() => setShowProfile(!showProfile)}
            className="btn btn-white btn-sm"
          >
            <Settings size={14} />
            <span>
              {showProfile ? 'Hide Profile Settings' : 'Profile Settings'}
            </span>
          </button>
          <Link href="/catalogues" className="btn btn-pink btn-sm">
            + Order More
          </Link>
        </div>
      </div>

      {notice === 'admin-only' ? (
        <p className="saved-note">That section is only for studio admins.</p>
      ) : null}

      {placedOrderNumber ? (
        <p className="saved-note">
          Order <strong>{placedOrderNumber}</strong> placed! Your items are held
          for you—watch your email or check back here for your shipping quote.
        </p>
      ) : null}

      {showProfile ? <ProfileSettingsPanel customer={customer} compact /> : null}

      {orders.length === 0 ? (
        <div className="card card-center">
          <h2 style={{ fontSize: 24, fontWeight: 700 }}>No orders yet</h2>
          <p
            className="muted-text"
            style={{ maxWidth: 448, margin: '8px auto 0' }}
          >
            Browse our UAAP Season 89 catalogues to pick stickers, magnets,
            keyrings, and tops.
          </p>
          <div style={{ marginTop: 24 }}>
            <Link href="/catalogues" className="btn btn-pink">
              Browse Catalogues →
            </Link>
          </div>
        </div>
      ) : (
        <div className={styles.ordersList}>
          {orders.map((order) => {
            const canCancel =
              order.order_status === 'Awaiting Shipping Fee' ||
              order.order_status === 'Pending Payment';
            const isShippedOrDone =
              order.order_status === 'Shipped' ||
              order.order_status === 'Completed';
            const isBusy = busyOrderId === order.order_id;

            return (
              <article key={order.order_id} className={styles.orderCard}>
                {/* Order Header */}
                <div className={styles.orderHeader}>
                  <div className={styles.orderHeaderLeft}>
                    <div className={styles.orderTitleRow}>
                      <h2 className={styles.orderNum}>{order.order_number}</h2>
                      <OrderStatusChip status={order.order_status} />
                    </div>
                    <p className={styles.orderMeta}>
                      Placed {formatManilaDate(order.created_at)} • Courier:{' '}
                      <strong style={{ color: '#0f172a' }}>
                        {order.shipment?.courier ?? '—'}
                      </strong>
                    </p>
                  </div>

                  <div className={styles.orderTotalBox}>
                    <p className={styles.orderTotalLabel}>Total Amount</p>
                    <p className={styles.orderTotalValue}>
                      {formatPeso(Number(order.total_amount))}
                    </p>
                  </div>
                </div>

                <div className={styles.orderBody}>
                  {/* Status Timeline */}
                  <OrderStatusTimeline
                    status={order.order_status}
                    audience="customer"
                  />

                  {/* Pending Payment Form */}
                  {order.order_status === 'Pending Payment' ? (
                    <PaymentSubmissionForm
                      order={order}
                      paymentQrCodes={paymentQrCodes}
                      onSubmitted={(payment) =>
                        handlePaymentSubmitted(order.order_id, payment)
                      }
                    />
                  ) : null}

                  {/* Submitted Payments */}
                  {order.payments.length > 0 ? (
                    <div className="card-cream" style={{ padding: 16 }}>
                      <h3 className="eyebrow" style={{ color: 'var(--black)' }}>
                        Your Submitted Payments
                      </h3>
                      <ul
                        style={{
                          marginTop: 10,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        {order.payments.map((pay) => (
                          <li
                            key={pay.payment_id}
                            className={styles.paymentRow}
                          >
                            <span>
                              <strong>{pay.payment_method}</strong> • Ref:{' '}
                              <code className="code-text">
                                {pay.reference_number}
                              </code>
                            </span>
                            <span
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                              }}
                            >
                              <strong>
                                {formatPeso(Number(pay.amount_paid))}
                              </strong>
                              <PaymentStatusChip status={pay.payment_status} />
                              {pay.receipt_image_url ? (
                                <a
                                  href={pay.receipt_image_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    textDecoration: 'underline',
                                  }}
                                >
                                  Receipt ↗
                                </a>
                              ) : null}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {/* Tracking Box */}
                  {isShippedOrDone && order.shipment ? (
                    <div className={styles.trackingCard}>
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <Truck size={16} />
                          <span
                            style={{
                              fontFamily: 'var(--font-title)',
                              fontSize: 14,
                              fontWeight: 700,
                            }}
                          >
                            Shipped via {order.shipment.courier}
                          </span>
                        </div>
                        <p style={{ fontSize: 12 }}>
                          Shipped on:{' '}
                          <strong>
                            {formatManilaDate(order.shipment.shipped_at)}
                          </strong>
                        </p>
                        {order.shipment.tracking_code ? (
                          <p style={{ fontSize: 12 }}>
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
                      </div>

                      <div className="btn-row" style={{ gap: 8 }}>
                        {order.shipment.tracking_code ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyTracking(
                                order.order_id,
                                order.shipment!.tracking_code!
                              )
                            }
                            className="btn btn-white btn-sm"
                          >
                            <Copy size={14} />
                            <span>
                              {copiedId === order.order_id ? 'Copied!' : 'Copy'}
                            </span>
                          </button>
                        ) : null}

                        {order.shipment.tracking_url ? (
                          <a
                            href={order.shipment.tracking_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-pink btn-sm"
                          >
                            <span>Track Order</span>
                            <ExternalLink size={14} />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  {/* Order Items & Destination */}
                  <div className={styles.itemsGrid}>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <h3 className="eyebrow" style={{ color: 'var(--black)' }}>
                        Items ({order.items.length})
                      </h3>
                      <ul
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        {order.items.map((item) => (
                          <li
                            key={item.order_item_id}
                            className={styles.itemLineCard}
                          >
                            <div>
                              <p
                                style={{
                                  fontFamily: 'var(--font-title)',
                                  fontWeight: 700,
                                }}
                              >
                                {formatShortDesignCode(item.front_design_code)}{' '}
                                • {item.merch_name} × {item.quantity}
                              </p>
                              <p
                                style={{
                                  fontSize: 12,
                                  color: 'var(--gray-text)',
                                }}
                              >
                                {item.requires_size_color
                                  ? `${item.size} / ${item.color}`
                                  : 'Standard'}
                                {item.back_design_code
                                  ? ` • Back: ${formatShortDesignCode(item.back_design_code)}`
                                  : ''}
                              </p>
                            </div>
                            <strong>
                              {formatPeso(Number(item.subtotal))}
                            </strong>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <h3 className="eyebrow" style={{ color: 'var(--black)' }}>
                        Shipping To
                      </h3>
                      {order.shipment ? (
                        <div className={styles.destCard}>
                          <p
                            style={{ fontWeight: 700, color: 'var(--black)' }}
                          >
                            {order.shipment.recipient_name} •{' '}
                            {order.shipment.recipient_phone}
                          </p>
                          <p>{order.shipment.shipping_address}</p>
                          {order.shipment.map_pin_or_notes ? (
                            <p style={{ color: 'var(--black)' }}>
                              Notes: {order.shipment.map_pin_or_notes}
                            </p>
                          ) : null}
                          <p
                            style={{
                              paddingTop: 4,
                              fontWeight: 600,
                              color: 'var(--black)',
                            }}
                          >
                            Shipping Fee:{' '}
                            {Number(order.shipment.shipping_fee) > 0
                              ? formatPeso(Number(order.shipment.shipping_fee))
                              : order.order_status === 'Awaiting Shipping Fee'
                                ? 'Waiting for quote'
                                : '₱0'}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* Customer Confirm Received */}
                  {order.order_status === 'Shipped' ? (
                    <div className={styles.cancelRow}>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleCompleteOrder(order.order_id)}
                        className="btn btn-blue btn-sm"
                      >
                        {isBusy
                          ? 'Saving...'
                          : 'Order Received • Mark Completed ✓'}
                      </button>
                    </div>
                  ) : null}

                  {/* Customer Cancel Action */}
                  {canCancel ? (
                    <div className={styles.cancelRow}>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleCancelOrder(order.order_id)}
                        className="btn btn-white btn-sm"
                      >
                        {isBusy ? 'Cancelling...' : 'Cancel Order'}
                      </button>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
