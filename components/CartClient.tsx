'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import { formatShortDesignCode } from '@/components/SelectionConfiguratorPanel';
import { formatPeso } from '@/lib/queries';

export interface HydratedCartItem {
  cart_item_id: number;
  quantity: number;
  material_id: number;
  material_name: string;
  size: string;
  color: string;
  stock: number;
  merch_code: string;
  merch_name: string;
  requires_size_color: boolean;
  unit_price: number;
  back_design_fee: number;
  front_design_code: string;
  front_design_name: string;
  back_design_code: string | null;
  back_design_name: string | null;
}

interface CartClientProps {
  initialItems: HydratedCartItem[];
}

const QTY_SAVE_DEBOUNCE_MS = 500;

function dispatchCartCount(count: number) {
  window.dispatchEvent(
    new CustomEvent('pbm-cart-updated', { detail: { cartCount: count } })
  );
}

export function CartClient({ initialItems }: CartClientProps) {
  const [items, setItems] = useState<HydratedCartItem[]>(initialItems);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [savingCount, setSavingCount] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(
    new Map()
  );
  const confirmedQtyRef = useRef<Map<number, number>>(
    new Map(initialItems.map((i) => [i.cart_item_id, i.quantity]))
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const t of timers.values()) {
        clearTimeout(t);
      }
      timers.clear();
    };
  }, []);

  const itemsSubtotal = items.reduce(
    (sum, item) =>
      sum + item.quantity * (item.unit_price + item.back_design_fee),
    0
  );
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const hasStockIssue = items.some((i) => i.stock < i.quantity || i.stock <= 0);

  function handleUpdateQuantity(item: HydratedCartItem, nextQty: number) {
    if (nextQty < 1 || nextQty > item.stock) return;
    setErrorMsg(null);

    // 1. Update UI optimistically & immediately (0ms lag on rapid clicks)
    const updatedItems = items.map((p) =>
      p.cart_item_id === item.cart_item_id ? { ...p, quantity: nextQty } : p
    );
    setItems(updatedItems);
    dispatchCartCount(updatedItems.reduce((s, i) => s + i.quantity, 0));

    // 2. Debounce the DB PATCH per cart_item_id so rapid clicks send 1 request
    const prevTimer = timersRef.current.get(item.cart_item_id);
    if (prevTimer) clearTimeout(prevTimer);

    const timer = setTimeout(async () => {
      timersRef.current.delete(item.cart_item_id);
      setSavingCount((c) => c + 1);
      try {
        const res = await fetch('/api/cart', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cart_item_id: item.cart_item_id,
            quantity: nextQty,
          }),
        });
        const json = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !json.ok) {
          setErrorMsg(json.error ?? 'Could not save quantity.');
          const fallbackQty =
            confirmedQtyRef.current.get(item.cart_item_id) ?? item.quantity;
          setItems((curr) => {
            const reverted = curr.map((p) =>
              p.cart_item_id === item.cart_item_id
                ? { ...p, quantity: fallbackQty }
                : p
            );
            dispatchCartCount(reverted.reduce((s, i) => s + i.quantity, 0));
            return reverted;
          });
          return;
        }
        confirmedQtyRef.current.set(item.cart_item_id, nextQty);
      } catch {
        setErrorMsg('Network error saving quantity.');
      } finally {
        setSavingCount((c) => Math.max(0, c - 1));
      }
    }, QTY_SAVE_DEBOUNCE_MS);

    timersRef.current.set(item.cart_item_id, timer);
  }

  async function handleRemove(cartItemId: number) {
    setErrorMsg(null);
    const pendingTimer = timersRef.current.get(cartItemId);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      timersRef.current.delete(cartItemId);
    }

    setRemovingId(cartItemId);
    try {
      const res = await fetch(`/api/cart?id=${cartItemId}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error ?? 'Could not remove item.');
        return;
      }

      confirmedQtyRef.current.delete(cartItemId);
      setItems((prev) => {
        const next = prev.filter((p) => p.cart_item_id !== cartItemId);
        dispatchCartCount(next.reduce((s, i) => s + i.quantity, 0));
        return next;
      });
    } catch {
      setErrorMsg('Network error removing item.');
    } finally {
      setRemovingId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-black bg-white p-10 text-center sm:p-14">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-black bg-[#ADD0E4]">
          <ShoppingBag className="h-6 w-6 text-black" />
        </div>
        <h2 className="font-heading text-2xl font-bold text-black">
          Your cart is empty
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#3F3F46]">
          Browse our UAAP Season 89 catalogues, click any player or graphic set,
          and pick your design codes and merch formats.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/catalogues"
            className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3 font-heading text-sm font-bold text-black transition-colors hover:bg-[#FA98A5]/80"
          >
            <span>Browse Catalogues →</span>
          </Link>
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 rounded-full border border-black bg-white px-6 py-3 font-heading text-sm font-bold text-black hover:bg-[#FFF9F3]"
          >
            <span>View My Orders</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Cart Line Items */}
      <div className="space-y-4 lg:col-span-8">
        {errorMsg ? (
          <div
            role="alert"
            className="rounded-xl border border-black bg-[#FA98A5]/50 px-4 py-3 text-sm font-semibold text-black"
          >
            {errorMsg}
          </div>
        ) : null}

        {items.map((item) => {
          const lineTotal =
            item.quantity * (item.unit_price + item.back_design_fee);
          const isRemoving = removingId === item.cart_item_id;
          const insufficient = item.stock < item.quantity || item.stock <= 0;

          return (
            <article
              key={item.cart_item_id}
              className="flex flex-col gap-4 rounded-2xl border border-black bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
            >
              <div className="flex items-start gap-4">
                <SafeBrandImage
                  src={`/images/merch-types/${item.merch_code}.svg`}
                  alt={item.merch_name}
                  label={item.merch_name}
                  className="h-20 w-20 shrink-0 rounded-xl border border-black"
                  imgClassName="p-1.5"
                  sizes="80px"
                />

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-black bg-[#ADD0E4] px-2.5 py-0.5 font-heading text-[11px] font-bold text-black uppercase">
                      {formatShortDesignCode(item.front_design_code)}
                    </span>
                    <span className="font-heading text-base font-bold text-black">
                      {item.merch_name}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-[#3F3F46]">
                    {item.front_design_name}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-0.5 text-xs text-[#3F3F46]">
                    {item.requires_size_color ? (
                      <span className="rounded-md border border-black/20 bg-[#FFF9F3] px-2 py-0.5 font-semibold text-black">
                        {item.size} • {item.color}
                      </span>
                    ) : null}
                    {item.back_design_code ? (
                      <span className="rounded-md border border-black/20 bg-[#FA98A5]/45 px-2 py-0.5 font-semibold text-black">
                        Back: {formatShortDesignCode(item.back_design_code)} (+
                        {formatPeso(item.back_design_fee)})
                      </span>
                    ) : null}
                    <span>
                      {formatPeso(item.unit_price + item.back_design_fee)} each
                    </span>
                  </div>

                  {insufficient ? (
                    <p className="text-xs font-bold text-[#DC2626]">
                      Only {item.stock} left in stock — reduce quantity or
                      remove.
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-black/15 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                <p className="font-heading text-lg font-bold text-black">
                  {formatPeso(lineTotal)}
                </p>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center overflow-hidden rounded-full border border-black bg-[#FFF9F3]">
                    <button
                      type="button"
                      disabled={isRemoving || item.quantity <= 1}
                      onClick={() =>
                        handleUpdateQuantity(item, item.quantity - 1)
                      }
                      aria-label="Decrease quantity"
                      className="flex h-8 w-8 items-center justify-center text-black hover:bg-[#ADD0E4]/45 disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-8 border-x border-black bg-white px-2 text-center font-heading text-xs font-bold text-black">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={isRemoving || item.quantity >= item.stock}
                      onClick={() =>
                        handleUpdateQuantity(item, item.quantity + 1)
                      }
                      aria-label="Increase quantity"
                      className="flex h-8 w-8 items-center justify-center text-black hover:bg-[#ADD0E4]/45 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isRemoving}
                    onClick={() => handleRemove(item.cart_item_id)}
                    aria-label="Remove item from cart"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black bg-white text-black transition-colors hover:bg-[#FA98A5] disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Summary Box */}
      <aside className="lg:col-span-4">
        <div className="sticky top-24 space-y-5 rounded-2xl border border-black bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3 py-0.5 font-heading text-xs font-bold text-black uppercase">
                Order Summary
              </span>
              <h2 className="mt-3 font-heading text-2xl font-bold text-black">
                {totalUnits} {totalUnits === 1 ? 'Item' : 'Items'}
              </h2>
            </div>
            {savingCount > 0 ? (
              <span className="rounded-full border border-black bg-[#FFF9F3] px-2.5 py-0.5 text-[11px] font-semibold text-[#3F3F46]">
                Saving...
              </span>
            ) : null}
          </div>

          <div className="space-y-2 border-y border-black/15 py-4 text-sm">
            <div className="flex justify-between text-[#3F3F46]">
              <span>Items Subtotal</span>
              <span className="font-bold text-black">
                {formatPeso(itemsSubtotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#3F3F46]">
              <span>Shipping Fee</span>
              <span className="font-medium text-black">Quoted by seller</span>
            </div>
          </div>

          <div className="rounded-xl border border-black bg-[#FFF9F3] p-3.5 text-xs leading-relaxed text-[#3F3F46]">
            Delivery-only &amp; cashless (GCash / Bank Transfer). No payment is
            collected until Micah quotes your courier fee.
          </div>

          <Link
            href={hasStockIssue ? '#' : '/checkout'}
            aria-disabled={hasStockIssue}
            onClick={(e) => {
              if (hasStockIssue) e.preventDefault();
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3.5 font-heading text-sm font-bold text-black transition-colors hover:bg-[#FA98A5]/80 aria-disabled:pointer-events-none aria-disabled:opacity-50"
          >
            <span>Proceed to Delivery Checkout →</span>
          </Link>

          <Link
            href="/catalogues"
            className="block text-center font-heading text-xs font-bold text-black underline underline-offset-4 hover:text-[#3F3F46]"
          >
            + Add more designs
          </Link>
        </div>
      </aside>
    </div>
  );
}
