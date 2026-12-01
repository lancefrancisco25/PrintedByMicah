'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ExternalLink, Truck, XCircle } from 'lucide-react';
import { formatShortDesignCode } from '@/components/SelectionConfiguratorPanel';
import type { AdminOrderDetail } from '@/lib/admin-queries';
import { formatPeso } from '@/lib/queries';
import { cn } from 'cn';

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
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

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

  async function patchOrder(
    actionKey: string,
    payload: Record<string, unknown>,
    successLabel: string
  ): Promise<boolean> {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyAction(actionKey);

    try {
      const res = await fetch(`/api/admin/orders/${order.order_id}`, {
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
        setErrorMsg(json.error ?? 'Action failed.');
        return false;
      }

      setSuccessMsg(
        json.emailSent
          ? `${successLabel} Customer email update sent.`
          : successLabel
      );
      setConfirmCancel(false);
      router.refresh();
      return true;
    } catch {
      setErrorMsg('Network error updating order.');
      return false;
    } finally {
      setBusyAction(null);
    }
  }

  async function handleQuoteShipping(e: React.FormEvent) {
    e.preventDefault();
    const fee = Number(shippingFeeInput);
    if (Number.isNaN(fee) || fee < 0) {
      setErrorMsg('Shipping fee must be ₱0 or greater.');
      return;
    }

    const ok = await patchOrder(
      'quote_shipping',
      { action: 'quote_shipping', shipping_fee: fee },
      `Shipping fee quoted (${formatPeso(fee)}). Order moved to Pending Payment with 24h deadline.`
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

  async function handleAdvanceStatus(
    nextStatus: 'In Production' | 'Ready' | 'Shipped' | 'Completed'
  ) {
    if (
      nextStatus === 'Shipped' &&
      !trackingCode.trim() &&
      !trackingUrl.trim()
    ) {
      setErrorMsg(
        'Enter at least a Tracking Code or Tracking URL before marking Shipped.'
      );
      return;
    }

    const ok = await patchOrder(
      'advance_status',
      {
        action: 'advance_status',
        next_status: nextStatus,
        ...(nextStatus === 'Shipped'
          ? {
              tracking_code: trackingCode.trim() || null,
              tracking_url: trackingUrl.trim() || null,
            }
          : {}),
      },
      `Order advanced to ${nextStatus}.`
    );
    if (!ok) return;

    setOrder((prev) => ({
      ...prev,
      order_status: nextStatus,
      shipment:
        nextStatus === 'Shipped' && prev.shipment
          ? {
              ...prev.shipment,
              tracking_code: trackingCode.trim() || null,
              tracking_url: trackingUrl.trim() || null,
              shipped_at: new Date().toISOString(),
            }
          : prev.shipment,
    }));
  }

  async function handleCancelOrder() {
    const ok = await patchOrder(
      'cancel_order',
      { action: 'cancel_order' },
      'Order cancelled and blank material stock restored.'
    );
    if (!ok) return;
    setOrder((prev) => ({ ...prev, order_status: 'Cancelled' }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 rounded-full border border-black bg-white px-4 py-1.5 font-heading text-xs font-bold text-black hover:bg-[#FFF9F3]"
        >
          ← Back to Order Queue
        </Link>
        <span
          className={cn(
            'rounded-full border border-black px-3.5 py-1 font-heading text-xs font-bold text-black',
            order.order_status === 'Pending Payment'
              ? 'bg-[#FA98A5]'
              : 'bg-[#ADD0E4]'
          )}
        >
          {order.order_status}
        </span>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-black bg-[#FA98A5]/55 px-4 py-3 text-sm font-semibold text-black"
        >
          {errorMsg}
        </div>
      ) : null}

      {successMsg ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-black bg-[#ADD0E4]/65 px-4 py-3 text-sm font-semibold text-black"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Workflow Controls */}
        <div className="space-y-6 lg:col-span-7">
          {/* Header Summary */}
          <div className="rounded-2xl border border-black bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-heading text-2xl font-bold text-black">
                  {order.order_number}
                </h2>
                <p className="mt-1 text-xs text-[#3F3F46]">
                  Placed {formatManila(order.created_at)}
                  {order.payment_due_at
                    ? ` • Payment Due ${formatManila(order.payment_due_at)}`
                    : ''}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs text-[#3F3F46]">Order Total</p>
                <p className="font-heading text-2xl font-bold text-black">
                  {formatPeso(order.total_amount)}
                </p>
              </div>
            </div>
          </div>

          {/* Step 2: Quote Shipping */}
          <form
            onSubmit={handleQuoteShipping}
            className="space-y-4 rounded-2xl border border-black bg-white p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3 py-0.5 font-heading text-[11px] font-bold text-black uppercase">
                  Step 2 • Quote Shipping
                </span>
                <h3 className="mt-2 font-heading text-lg font-bold text-black">
                  Courier: {order.shipment?.courier ?? '—'}
                </h3>
              </div>
              <span className="text-xs font-semibold text-[#3F3F46]">
                Items: {formatPeso(itemsSubtotal)}
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="admin-shipping-fee"
                  className="mb-1.5 block font-heading text-xs font-bold text-black uppercase"
                >
                  Shipping Fee (₱)
                </label>
                <input
                  id="admin-shipping-fee"
                  type="number"
                  step="0.01"
                  min="0"
                  disabled={!canQuoteShipping || busyAction !== null}
                  value={shippingFeeInput}
                  onChange={(e) => setShippingFeeInput(e.target.value)}
                  className="h-11 w-full rounded-xl border border-black bg-[#FFF9F3] px-3.5 text-sm text-black focus:bg-white focus:outline-2 focus:outline-black disabled:opacity-50"
                />
              </div>
              <button
                type="submit"
                disabled={!canQuoteShipping || busyAction !== null}
                className="h-11 rounded-full border border-black bg-[#FA98A5] px-6 font-heading text-xs font-bold text-black hover:bg-[#FA98A5]/80 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                {busyAction === 'quote_shipping'
                  ? 'Saving...'
                  : 'Quote & Request Payment →'}
              </button>
            </div>
          </form>

          {/* Step 3: Verify Cashless Payment */}
          <div className="space-y-4 rounded-2xl border border-black bg-white p-6">
            <div>
              <span className="inline-block rounded-full border border-black bg-[#FA98A5] px-3 py-0.5 font-heading text-[11px] font-bold text-black uppercase">
                Step 3 • Verify Payment
              </span>
              <h3 className="mt-2 font-heading text-lg font-bold text-black">
                Submitted GCash / Bank Transfer References
              </h3>
            </div>

            {order.payments.length === 0 ? (
              <p className="rounded-xl border border-black/15 bg-[#FFF9F3] p-4 text-xs text-[#3F3F46]">
                No payment reference submitted by the customer yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {order.payments.map((pay) => (
                  <li
                    key={pay.payment_id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-black bg-[#FFF9F3] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-0.5 text-xs">
                      <p className="font-heading text-sm font-bold text-black">
                        {pay.payment_method} • {formatPeso(Number(pay.amount_paid))}
                      </p>
                      <p>
                        Ref:{' '}
                        <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-black">
                          {pay.reference_number}
                        </code>
                      </p>
                      <p className="text-[#3F3F46]">
                        Status: <strong>{pay.payment_status}</strong>
                        {pay.paid_at ? ` • Verified ${formatManila(pay.paid_at)}` : ''}
                      </p>
                    </div>

                    {pay.payment_status === 'Pending' ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() =>
                            handleVerifyPayment(pay.payment_id, 'Paid')
                          }
                          className="rounded-full border border-black bg-[#ADD0E4] px-4 py-1.5 font-heading text-xs font-bold text-black hover:bg-[#ADD0E4]/80 disabled:opacity-50"
                        >
                          Mark Paid (→ Queued)
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() =>
                            handleVerifyPayment(pay.payment_id, 'Failed')
                          }
                          className="rounded-full border border-black bg-white px-4 py-1.5 font-heading text-xs font-bold text-black hover:bg-[#FA98A5]/45 disabled:opacity-50"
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
          <div className="space-y-4 rounded-2xl border border-black bg-white p-6">
            <div>
              <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3 py-0.5 font-heading text-[11px] font-bold text-black uppercase">
                Step 4 • Production &amp; Dispatch
              </span>
              <h3 className="mt-2 font-heading text-lg font-bold text-black">
                Fulfillment Controls
              </h3>
            </div>

            {order.order_status === 'Queued' ? (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleAdvanceStatus('In Production')}
                className="rounded-full border border-black bg-[#FA98A5] px-6 py-3 font-heading text-sm font-bold text-black hover:bg-[#FA98A5]/80 disabled:opacity-50"
              >
                Start Production (Queued → In Production) →
              </button>
            ) : null}

            {order.order_status === 'In Production' ? (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleAdvanceStatus('Ready')}
                className="rounded-full border border-black bg-[#FA98A5] px-6 py-3 font-heading text-sm font-bold text-black hover:bg-[#FA98A5]/80 disabled:opacity-50"
              >
                Finish Packing (In Production → Ready) →
              </button>
            ) : null}

            {order.order_status === 'Ready' ? (
              <div className="space-y-4 rounded-xl border border-black bg-[#FFF9F3] p-4">
                <p className="text-xs font-semibold text-black">
                  Enter at least a Tracking Code or a Tracking URL to mark
                  Shipped:
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="admin-tracking-code"
                      className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                    >
                      Tracking Code / AWB
                    </label>
                    <input
                      id="admin-tracking-code"
                      type="text"
                      value={trackingCode}
                      onChange={(e) => setTrackingCode(e.target.value)}
                      placeholder="e.g. JNT-90881234"
                      className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black focus:outline-2 focus:outline-black"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="admin-tracking-url"
                      className="mb-1 block font-heading text-xs font-bold text-black uppercase"
                    >
                      Tracking URL
                    </label>
                    <input
                      id="admin-tracking-url"
                      type="url"
                      value={trackingUrl}
                      onChange={(e) => setTrackingUrl(e.target.value)}
                      placeholder="https://www.jtexpress.ph/..."
                      className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black focus:outline-2 focus:outline-black"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleAdvanceStatus('Shipped')}
                  className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-2.5 font-heading text-sm font-bold text-black hover:bg-[#FA98A5]/80 disabled:opacity-50"
                >
                  <Truck className="h-4 w-4" />
                  <span>Dispatch &amp; Mark Shipped →</span>
                </button>
              </div>
            ) : null}

            {order.order_status === 'Shipped' ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-black bg-[#ADD0E4]/45 p-4 text-xs">
                  <p className="font-bold text-black">
                    Shipped at {formatManila(order.shipment?.shipped_at ?? null)}
                  </p>
                  {order.shipment?.tracking_code ? (
                    <p className="mt-1">
                      Tracking Code:{' '}
                      <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold">
                        {order.shipment.tracking_code}
                      </code>
                    </p>
                  ) : null}
                  {order.shipment?.tracking_url ? (
                    <a
                      href={order.shipment.tracking_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-bold underline"
                    >
                      <span>Open Courier Tracking</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleAdvanceStatus('Completed')}
                  className="rounded-full border border-black bg-[#FA98A5] px-6 py-2.5 font-heading text-sm font-bold text-black hover:bg-[#FA98A5]/80 disabled:opacity-50"
                >
                  Mark Completed →
                </button>
              </div>
            ) : null}

            {order.order_status === 'Completed' ? (
              <p className="text-sm font-semibold text-black">
                Order completed.
              </p>
            ) : null}

            {order.order_status === 'Cancelled' ? (
              <div className="flex items-center gap-2 text-sm font-bold text-black">
                <XCircle className="h-4 w-4" />
                <span>Order cancelled and blank stock restored.</span>
              </div>
            ) : null}

            {(order.order_status === 'Awaiting Shipping Fee' ||
              order.order_status === 'Pending Payment') ? (
              <p className="text-xs text-[#3F3F46]">
                Production actions unlock after payment is verified (status:{' '}
                <strong>Queued</strong>).
              </p>
            ) : null}
          </div>

          {/* Cancel Order Before In Production */}
          {canCancel ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black bg-[#FFF9F3] p-5">
              <div>
                <p className="font-heading text-sm font-bold text-black">
                  Cancel &amp; Restock Blanks
                </p>
                <p className="text-xs text-[#3F3F46]">
                  Allowed before In Production. Restores all deducted blank
                  material stock atomically.
                </p>
              </div>

              {confirmCancel ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={handleCancelOrder}
                    className="rounded-full border border-black bg-[#FA98A5] px-4 py-2 font-heading text-xs font-bold text-black"
                  >
                    {busyAction === 'cancel_order'
                      ? 'Cancelling...'
                      : 'Confirm Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(false)}
                    className="rounded-full border border-black bg-white px-4 py-2 font-heading text-xs font-bold text-black"
                  >
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmCancel(true)}
                  className="rounded-full border border-black bg-white px-4 py-2 font-heading text-xs font-bold text-black hover:bg-[#FA98A5]/50"
                >
                  Cancel Order
                </button>
              )}
            </div>
          ) : null}
        </div>

        {/* Right Column: Customer, Delivery & Items */}
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-3 rounded-2xl border border-black bg-white p-6">
            <h3 className="font-heading text-sm font-bold tracking-wider text-black uppercase">
              Customer &amp; Delivery
            </h3>
            {order.shipment ? (
              <div className="space-y-1.5 text-sm text-[#3F3F46]">
                <p className="font-bold text-black">
                  {order.shipment.recipient_name} •{' '}
                  {order.shipment.recipient_phone}
                </p>
                <p className="text-xs">{order.customer?.email}</p>
                <p className="pt-1 text-black">
                  {order.shipment.shipping_address}
                </p>
                {order.shipment.map_pin_or_notes ? (
                  <p className="rounded-lg border border-black/15 bg-[#FFF9F3] p-2.5 text-xs text-black">
                    <strong>Notes:</strong> {order.shipment.map_pin_or_notes}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="space-y-3 rounded-2xl border border-black bg-white p-6">
            <h3 className="font-heading text-sm font-bold tracking-wider text-black uppercase">
              Order Items ({order.items.length})
            </h3>
            <ul className="divide-y divide-black/15">
              {order.items.map((item) => (
                <li
                  key={item.order_item_id}
                  className="flex items-start justify-between gap-3 py-3 text-sm"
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
                    {formatPeso(item.subtotal)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="space-y-1 border-t border-black/15 pt-3 text-xs">
              <div className="flex justify-between text-[#3F3F46]">
                <span>Items Subtotal</span>
                <span className="font-semibold text-black">
                  {formatPeso(itemsSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#3F3F46]">
                <span>Shipping Fee</span>
                <span className="font-semibold text-black">
                  {formatPeso(Number(order.shipment?.shipping_fee ?? 0))}
                </span>
              </div>
              <div className="flex justify-between pt-1 font-heading text-base font-bold text-black">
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
