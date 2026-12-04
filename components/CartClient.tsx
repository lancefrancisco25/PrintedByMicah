'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import { formatShortDesignCode } from '@/components/SelectionConfiguratorPanel';
import { formatPeso } from '@/lib/queries';
import { joinClasses } from '@/lib/utils';
import styles from './CartCheckout.module.css';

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

    const updatedItems = items.map((p) =>
      p.cart_item_id === item.cart_item_id ? { ...p, quantity: nextQty } : p
    );
    setItems(updatedItems);
    dispatchCartCount(updatedItems.reduce((s, i) => s + i.quantity, 0));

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
      <div className="card card-center">
        <div className={styles.emptyIconBox}>
          <ShoppingBag size={24} />
        </div>
        <h2 style={{ fontSize: 24, fontWeight: 700 }}>Your cart is empty</h2>
        <p
          className="muted-text"
          style={{ maxWidth: 448, margin: '8px auto 0' }}
        >
          Start with a player or school sheet—turn any design into stickers,
          magnets, keyrings, or tops.
        </p>
        <div className="btn-row-center" style={{ marginTop: 28 }}>
          <Link href="/catalogues" className="btn btn-pink">
            <span>Shop Designs →</span>
          </Link>
          <Link href="/orders" className="btn btn-white">
            <span>View My Orders</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.twoColLayout}>
      {/* Cart Items */}
      <div className={styles.leftStack}>
        {errorMsg ? (
          <div role="alert" className="alert-error">
            {errorMsg}
          </div>
        ) : null}

        {items.map((item) => {
          const lineTotal =
            item.quantity * (item.unit_price + item.back_design_fee);
          const isRemoving = removingId === item.cart_item_id;
          const insufficient = item.stock < item.quantity || item.stock <= 0;

          return (
            <article key={item.cart_item_id} className={styles.cartItemCard}>
              <div className={styles.itemLeft}>
                <SafeBrandImage
                  src={`/images/merch-types/${item.merch_code}.svg`}
                  alt={item.merch_name}
                  label={item.merch_name}
                  className={styles.itemThumb}
                  imgClassName={styles.itemThumbImg}
                  sizes="80px"
                />

                <div className={styles.itemInfo}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <span className="badge badge-blue">
                      {formatShortDesignCode(item.front_design_code)}
                    </span>
                    <span style={{ fontFamily: 'var(--font-title)', fontSize: 16, fontWeight: 700 }}>
                      {item.merch_name}
                    </span>
                  </div>

                  <p className="muted-text" style={{ fontWeight: 500 }}>
                    {item.front_design_name}
                  </p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 2, fontSize: 12, color: 'var(--gray-text)' }}>
                    {item.requires_size_color ? (
                      <span className={styles.tagChip}>
                        {item.size} • {item.color}
                      </span>
                    ) : null}
                    {item.back_design_code ? (
                      <span
                        className={joinClasses(styles.tagChip, styles.tagChipPink)}
                      >
                        Back: {formatShortDesignCode(item.back_design_code)} (+
                        {formatPeso(item.back_design_fee)})
                      </span>
                    ) : null}
                    <span>
                      {formatPeso(item.unit_price + item.back_design_fee)} each
                    </span>
                  </div>

                  {insufficient ? (
                    <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--red-text)' }}>
                      Only {item.stock} left in stock — reduce quantity or
                      remove.
                    </p>
                  ) : null}
                </div>
              </div>

              <div className={styles.itemActions}>
                <p className={styles.itemPrice}>{formatPeso(lineTotal)}</p>

                <div className={styles.qtyRow}>
                  <div className={styles.stepper}>
                    <button
                      type="button"
                      disabled={isRemoving || item.quantity <= 1}
                      onClick={() =>
                        handleUpdateQuantity(item, item.quantity - 1)
                      }
                      aria-label="Decrease quantity"
                      className={styles.stepperBtn}
                    >
                      <Minus size={14} />
                    </button>
                    <span className={styles.qtyNum}>{item.quantity}</span>
                    <button
                      type="button"
                      disabled={isRemoving || item.quantity >= item.stock}
                      onClick={() =>
                        handleUpdateQuantity(item, item.quantity + 1)
                      }
                      aria-label="Increase quantity"
                      className={styles.stepperBtn}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isRemoving}
                    onClick={() => handleRemove(item.cart_item_id)}
                    aria-label="Remove item from cart"
                    className={styles.trashBtn}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Summary Sidebar */}
      <aside>
        <div className={joinClasses('card card-padded', styles.stickySummary)}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <span className="badge badge-blue">Order Summary</span>
              <h2 style={{ marginTop: 12, fontSize: 24, fontWeight: 700 }}>
                {totalUnits} {totalUnits === 1 ? 'Item' : 'Items'}
              </h2>
            </div>
            {savingCount > 0 ? (
              <span className="badge badge-cream">Saving...</span>
            ) : null}
          </div>

          <div className={styles.summaryRows}>
            <div className={styles.summaryLine}>
              <span style={{ color: 'var(--gray-text)' }}>Items Subtotal</span>
              <strong style={{ color: 'var(--black)' }}>
                {formatPeso(itemsSubtotal)}
              </strong>
            </div>
            <div className={styles.summaryLine}>
              <span style={{ color: 'var(--gray-text)' }}>Shipping Fee</span>
              <span style={{ fontWeight: 600 }}>Quoted before you pay</span>
            </div>
          </div>

          <div className={styles.noteBox}>
            No payment yet! You&apos;ll only pay via GCash or Bank Transfer once
            Micah confirms your courier fee.
          </div>

          <Link
            href={hasStockIssue ? '#' : '/checkout'}
            aria-disabled={hasStockIssue}
            onClick={(e) => {
              if (hasStockIssue) e.preventDefault();
            }}
            className={joinClasses(
              'btn btn-pink btn-full',
              hasStockIssue && 'btn-disabled'
            )}
          >
            Continue to Checkout →
          </Link>

          <Link
            href="/catalogues"
            className="text-link"
            style={{ textAlign: 'center', fontSize: 12 }}
          >
            + Add more designs
          </Link>
        </div>
      </aside>
    </div>
  );
}
