'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Settings,
  Truck,
  XCircle,
} from 'lucide-react';
import { ProfileSettingsPanel } from '@/components/ProfileSettingsPanel';
import { formatShortDesignCode } from '@/components/SelectionConfiguratorPanel';
import type { CustomerRow } from '@/lib/auth';
import { formatPeso } from '@/lib/queries';
import {
  PAYMENT_METHODS,
  paymentSubmissionSchema,
} from '@/lib/validation';
import type { Database, OrderStatus } from '@/types/database';
import { cn } from 'cn';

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

const ORDER_STEPS: OrderStatus[] = [
  'Awaiting Shipping Fee',
  'Pending Payment',
  'Queued',
  'In Production',
  'Ready',
  'Shipped',
  'Completed',
];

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

function CountdownBadge({ dueAt }: { dueAt: string | null }) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNowMs(Date.now());
    const initId = window.setTimeout(update, 0);
    const intervalId = window.setInterval(update, 1000);
    return () => {
      window.clearTimeout(initId);
      window.clearInterval(intervalId);
    };
  }, []);

  if (!dueAt) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-black bg-white px-3 py-1 font-heading text-xs font-bold text-black">
        <Clock className="h-3.5 w-3.5" />
        <span>24h Payment Window Active</span>
      </span>
    );
  }

  if (nowMs === null) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#FA98A5] px-3 py-1 font-heading text-xs font-bold text-black">
        <Clock className="h-3.5 w-3.5" />
        <span>Due {formatManilaDate(dueAt)}</span>
      </span>
    );
  }

  const diffMs = new Date(dueAt).getTime() - nowMs;
  if (diffMs <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#FA98A5] px-3 py-1 font-heading text-xs font-bold text-black">
        <Clock className="h-3.5 w-3.5" />
        <span>Payment Deadline Passed</span>
      </span>
    );
  }

  const totalSec = Math.floor(diffMs / 1000);
  const hrs = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#FA98A5] px-3 py-1 font-mono text-xs font-bold text-black">
      <Clock className="h-3.5 w-3.5" />
      <span>
        Pay within {hrs}:{mins}:{secs}
      </span>
    </span>
  );
}

function PaymentSubmissionForm({
  order,
  onSubmitted,
}: {
  order: HydratedOrder;
  onSubmitted: (payment: PaymentRow) => void;
}) {
  const [method, setMethod] = useState<'GCash' | 'Bank Transfer'>('GCash');
  const [amountPaid, setAmountPaid] = useState(
    String(Number(order.total_amount).toFixed(2))
  );
  const [referenceNumber, setReferenceNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = paymentSubmissionSchema.safeParse({
      payment_method: method,
      amount_paid: Number(amountPaid),
      reference_number: referenceNumber,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? 'Invalid payment details.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/orders/${order.order_id}/payment`, {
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
        setErrorMsg(json.error ?? 'Failed to submit payment.');
        return;
      }

      setReferenceNumber('');
      onSubmitted(json.payment);
    } catch {
      setErrorMsg('Network error submitting payment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-black bg-[#FFF9F3] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded-full border border-black bg-[#FA98A5] px-3 py-0.5 font-heading text-[11px] font-bold text-black uppercase">
            Action Required • Cashless Payment
          </span>
          <h3 className="mt-2 font-heading text-lg font-bold text-black">
            Submit GCash / Bank Transfer Reference
          </h3>
        </div>
        <CountdownBadge dueAt={order.payment_due_at} />
      </div>

      {/* Quoted Breakdown + Payment Accounts */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-black bg-white p-3.5 text-xs">
          <p className="font-heading font-bold tracking-wider text-black uppercase">
            Quoted Breakdown
          </p>
          <div className="mt-2 space-y-1 text-[#3F3F46]">
            <div className="flex justify-between">
              <span>Quoted Shipping ({order.shipment?.courier})</span>
              <span className="font-bold text-black">
                {formatPeso(Number(order.shipment?.shipping_fee ?? 0))}
              </span>
            </div>
            <div className="flex justify-between border-t border-black/15 pt-1 font-heading text-sm font-bold text-black">
              <span>Total Amount Due</span>
              <span>{formatPeso(Number(order.total_amount))}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-black bg-[#ADD0E4]/45 p-3.5 text-xs">
          <p className="font-heading font-bold tracking-wider text-black uppercase">
            Cashless Payment Channels
          </p>
          <p className="mt-1.5 text-black">
            <strong>GCash / Bank Transfer:</strong> PrintedByMicah Studio (send
            exact total &amp; enter your reference number below for verification).
          </p>
        </div>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-black bg-[#FA98A5]/55 px-3.5 py-2.5 text-xs font-semibold text-black"
        >
          {errorMsg}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor={`pay-method-${order.order_id}`}
            className="mb-1 block font-heading text-xs font-bold text-black uppercase"
          >
            Method
          </label>
          <select
            id={`pay-method-${order.order_id}`}
            value={method}
            onChange={(e) =>
              setMethod(e.target.value as 'GCash' | 'Bank Transfer')
            }
            className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm font-semibold text-black focus:outline-2 focus:outline-black"
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`pay-amount-${order.order_id}`}
            className="mb-1 block font-heading text-xs font-bold text-black uppercase"
          >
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
            className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black focus:outline-2 focus:outline-black"
          />
        </div>

        <div>
          <label
            htmlFor={`pay-ref-${order.order_id}`}
            className="mb-1 block font-heading text-xs font-bold text-black uppercase"
          >
            Reference Number *
          </label>
          <input
            id={`pay-ref-${order.order_id}`}
            type="text"
            required
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
            placeholder="e.g. GCASH-90123456"
            className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black placeholder:text-[#3F3F46]/60 focus:outline-2 focus:outline-black"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center justify-center rounded-full border border-black bg-[#FA98A5] px-6 py-2.5 font-heading text-xs font-bold text-black disabled:opacity-60 sm:text-sm"
      >
        <span>{submitting ? 'Submitting...' : 'Submit Payment Reference →'}</span>
      </button>
    </form>
  );
}

export function OrdersClient({
  customer,
  initialOrders,
  placedOrderNumber,
  notice,
}: {
  customer: CustomerRow;
  initialOrders: HydratedOrder[];
  placedOrderNumber: string | null;
  notice: string | null;
}) {
  const router = useRouter();
  const [orders, setOrders] = useState<HydratedOrder[]>(initialOrders);
  const [showProfile, setShowProfile] = useState(false);
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  async function handleCopyTracking(orderId: number, code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(orderId);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  }

  async function handleCancelOrder(orderId: number) {
    setCancelError(null);
    setCancellingId(orderId);

    try {
      const res = await fetch(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !json.ok) {
        setCancelError(json.error ?? 'Could not cancel order.');
        return;
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.order_id === orderId ? { ...o, order_status: 'Cancelled' } : o
        )
      );
      setConfirmCancelId(null);
      router.refresh();
    } catch {
      setCancelError('Network error cancelling order.');
    } finally {
      setCancellingId(null);
    }
  }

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
    <div className="space-y-8">
      {/* Header & Profile Toggle */}
      <div className="flex flex-col justify-between gap-4 border-b border-black pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-heading text-xs font-bold tracking-widest text-[#3F3F46] uppercase">
            Signed in as {customer.full_name}
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-black sm:text-4xl">
            My Orders &amp; Tracking
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowProfile((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border border-black bg-white px-4 py-2 font-heading text-xs font-bold text-black hover:bg-[#ADD0E4]/45"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>{showProfile ? 'Hide Profile Settings' : 'Profile Settings'}</span>
          </button>
          <Link
            href="/catalogues"
            className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#FA98A5] px-4 py-2 font-heading text-xs font-bold text-black"
          >
            <span>+ Order More</span>
          </Link>
        </div>
      </div>

      {notice === 'admin-only' ? (
        <div
          role="alert"
          className="rounded-xl border border-black bg-[#FA98A5]/55 px-4 py-3 text-sm font-semibold text-black"
        >
          Admin access is restricted to studio administrator accounts.
        </div>
      ) : null}

      {placedOrderNumber ? (
        <div
          role="status"
          className="rounded-2xl border border-black bg-[#ADD0E4]/65 p-5"
        >
          <p className="font-heading text-base font-bold text-black">
            Order {placedOrderNumber} placed!
          </p>
          <p className="mt-1 text-sm text-black">
            Your blank stock is reserved. Once Micah quotes your shipping fee,
            your status will update to <strong>Pending Payment</strong> with
            your 24-hour GCash / Bank Transfer window.
          </p>
        </div>
      ) : null}

      {cancelError ? (
        <div
          role="alert"
          className="rounded-xl border border-black bg-[#FA98A5]/55 px-4 py-3 text-sm font-semibold text-black"
        >
          {cancelError}
        </div>
      ) : null}

      {showProfile ? <ProfileSettingsPanel customer={customer} compact /> : null}

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-black bg-white p-12 text-center">
          <h2 className="font-heading text-2xl font-bold text-black">
            No orders yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#3F3F46]">
            Browse our UAAP Season 89 catalogues to pick stickers, magnets,
            keyrings, and tops.
          </p>
          <div className="mt-6">
            <Link
              href="/catalogues"
              className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3 font-heading text-sm font-bold text-black"
            >
              Browse Catalogues →
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const currentStepIdx = ORDER_STEPS.indexOf(order.order_status);
            const isCancelled = order.order_status === 'Cancelled';
            const canCancel =
              order.order_status === 'Awaiting Shipping Fee' ||
              order.order_status === 'Pending Payment';
            const isShippedOrDone =
              order.order_status === 'Shipped' ||
              order.order_status === 'Completed';

            return (
              <article
                key={order.order_id}
                className="overflow-hidden rounded-2xl border border-black bg-white"
              >
                {/* Order Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black bg-[#FFF9F3] px-5 py-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-heading text-lg font-bold text-black sm:text-xl">
                        {order.order_number}
                      </h2>
                      <span
                        className={cn(
                          'rounded-full border border-black px-3 py-0.5 font-heading text-xs font-bold text-black',
                          isCancelled
                            ? 'bg-[#FA98A5]/60'
                            : order.order_status === 'Pending Payment'
                              ? 'bg-[#FA98A5]'
                              : 'bg-[#ADD0E4]'
                        )}
                      >
                        {order.order_status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#3F3F46]">
                      Placed {formatManilaDate(order.created_at)} • Courier:{' '}
                      <strong className="text-black">
                        {order.shipment?.courier ?? '—'}
                      </strong>
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-[#3F3F46]">Total Amount</p>
                    <p className="font-heading text-xl font-bold text-black">
                      {formatPeso(Number(order.total_amount))}
                    </p>
                  </div>
                </div>

                <div className="space-y-6 p-5 sm:p-6">
                  {/* Visual Status Stepper */}
                  {isCancelled ? (
                    <div className="flex items-center gap-2.5 rounded-xl border border-black bg-[#FA98A5]/45 px-4 py-3 text-sm font-bold text-black">
                      <XCircle className="h-4 w-4 shrink-0" />
                      <span>
                        This order was cancelled and its blank stock was
                        restored.
                      </span>
                    </div>
                  ) : (
                    <div className="overflow-x-auto pb-1">
                      <ol className="grid min-w-[640px] grid-cols-7 gap-2">
                        {ORDER_STEPS.map((step, idx) => {
                          const completed =
                            currentStepIdx >= 0 && idx < currentStepIdx;
                          const current = idx === currentStepIdx;
                          return (
                            <li
                              key={step}
                              className={cn(
                                'flex flex-col items-center rounded-xl border border-black p-2.5 text-center',
                                current
                                  ? 'bg-[#FA98A5]'
                                  : completed
                                    ? 'bg-[#ADD0E4]/65'
                                    : 'bg-[#FFF9F3] opacity-65'
                              )}
                            >
                              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-black bg-white font-heading text-[11px] font-bold text-black">
                                {completed ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  idx + 1
                                )}
                              </span>
                              <span className="mt-1.5 font-heading text-[11px] leading-tight font-bold text-black">
                                {step}
                              </span>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  )}

                  {/* Pending Payment Form */}
                  {order.order_status === 'Pending Payment' ? (
                    <PaymentSubmissionForm
                      order={order}
                      onSubmitted={(payment) =>
                        handlePaymentSubmitted(order.order_id, payment)
                      }
                    />
                  ) : null}

                  {/* Submitted Payments List */}
                  {order.payments.length > 0 ? (
                    <div className="rounded-xl border border-black bg-[#FFF9F3] p-4">
                      <h3 className="font-heading text-xs font-bold tracking-wider text-black uppercase">
                        Submitted Cashless Payments
                      </h3>
                      <ul className="mt-2.5 space-y-2 text-xs">
                        {order.payments.map((pay) => (
                          <li
                            key={pay.payment_id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/20 bg-white px-3 py-2"
                          >
                            <span>
                              <strong>{pay.payment_method}</strong> • Ref:{' '}
                              <code className="font-mono font-bold">
                                {pay.reference_number}
                              </code>
                            </span>
                            <span className="flex items-center gap-2">
                              <strong>
                                {formatPeso(Number(pay.amount_paid))}
                              </strong>
                              <span className="rounded-full border border-black bg-[#ADD0E4] px-2 py-0.5 text-[10px] font-bold uppercase">
                                {pay.payment_status}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {/* Shipped Tracking Details */}
                  {isShippedOrDone && order.shipment ? (
                    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-black bg-[#ADD0E4]/55 p-4 sm:flex-row sm:items-center">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Truck className="h-4 w-4 text-black" />
                          <span className="font-heading text-sm font-bold text-black">
                            Shipped via {order.shipment.courier}
                          </span>
                        </div>
                        <p className="text-xs text-black">
                          Shipped on:{' '}
                          <strong>
                            {formatManilaDate(order.shipment.shipped_at)}
                          </strong>
                        </p>
                        {order.shipment.tracking_code ? (
                          <p className="text-xs text-black">
                            Tracking Code:{' '}
                            <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold">
                              {order.shipment.tracking_code}
                            </code>
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {order.shipment.tracking_code ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyTracking(
                                order.order_id,
                                order.shipment!.tracking_code!
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-black bg-white px-4 py-2 font-heading text-xs font-bold text-black hover:bg-[#FFF9F3]"
                          >
                            <Copy className="h-3.5 w-3.5" />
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
                            className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#FA98A5] px-4 py-2 font-heading text-xs font-bold text-black"
                          >
                            <span>Track Order</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  {/* Order Items & Delivery Info */}
                  <div className="grid grid-cols-1 gap-4 border-t border-black/15 pt-4 md:grid-cols-12">
                    <div className="space-y-2 md:col-span-7">
                      <h3 className="font-heading text-xs font-bold tracking-wider text-black uppercase">
                        Items ({order.items.length})
                      </h3>
                      <ul className="space-y-2 text-sm">
                        {order.items.map((item) => (
                          <li
                            key={item.order_item_id}
                            className="flex items-start justify-between gap-3 rounded-xl border border-black/15 bg-[#FFF9F3] px-3.5 py-2.5"
                          >
                            <div>
                              <p className="font-heading font-bold text-black">
                                {formatShortDesignCode(item.front_design_code)} •{' '}
                                {item.merch_name} × {item.quantity}
                              </p>
                              <p className="text-xs text-[#3F3F46]">
                                {item.requires_size_color
                                  ? `${item.size} / ${item.color}`
                                  : 'Standard'}
                                {item.back_design_code
                                  ? ` • Back: ${formatShortDesignCode(item.back_design_code)}`
                                  : ''}
                              </p>
                            </div>
                            <span className="font-bold text-black">
                              {formatPeso(Number(item.subtotal))}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2 md:col-span-5">
                      <h3 className="font-heading text-xs font-bold tracking-wider text-black uppercase">
                        Delivery Destination
                      </h3>
                      {order.shipment ? (
                        <div className="space-y-1 rounded-xl border border-black/15 bg-[#FFF9F3] p-3.5 text-xs text-[#3F3F46]">
                          <p className="font-bold text-black">
                            {order.shipment.recipient_name} •{' '}
                            {order.shipment.recipient_phone}
                          </p>
                          <p>{order.shipment.shipping_address}</p>
                          {order.shipment.map_pin_or_notes ? (
                            <p className="text-black">
                              Notes: {order.shipment.map_pin_or_notes}
                            </p>
                          ) : null}
                          <p className="pt-1 font-semibold text-black">
                            Shipping Fee:{' '}
                            {Number(order.shipment.shipping_fee) > 0
                              ? formatPeso(Number(order.shipment.shipping_fee))
                              : order.order_status === 'Awaiting Shipping Fee'
                                ? 'Pending seller quote'
                                : '₱0'}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* Self-Cancel Action (ONLY while Awaiting Shipping Fee or Pending Payment) */}
                  {canCancel ? (
                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-black/15 pt-4">
                      {confirmCancelId === order.order_id ? (
                        <>
                          <span className="text-xs font-semibold text-[#3F3F46]">
                            Cancel order and restore blank stock?
                          </span>
                          <button
                            type="button"
                            disabled={cancellingId === order.order_id}
                            onClick={() => handleCancelOrder(order.order_id)}
                            className="rounded-full border border-black bg-[#FA98A5] px-4 py-1.5 font-heading text-xs font-bold text-black"
                          >
                            {cancellingId === order.order_id
                              ? 'Cancelling...'
                              : 'Confirm Cancel'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="rounded-full border border-black bg-white px-4 py-1.5 font-heading text-xs font-bold text-black"
                          >
                            Keep Order
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(order.order_id)}
                          className="rounded-full border border-black bg-white px-4 py-1.5 font-heading text-xs font-bold text-black hover:bg-[#FA98A5]/45"
                        >
                          Cancel Order
                        </button>
                      )}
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
