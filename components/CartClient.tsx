'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import { formatShortDesignCode } from '@/components/SelectionConfiguratorPanel';
import { fetchWithAuth } from '@/lib/client-fetch';
import { formatPeso } from '@/lib/queries';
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

// Notifies the Navbar cart badge when the total item count changes
function dispatchCartCount(count: number) {
  window.dispatchEvent(
    new CustomEvent('pbm-cart-updated', { detail: { cartCount: count } })
  );
}

export function CartClient({ initialItems }: CartClientProps) {
  // Stores the list of items currently in the customer's cart
  const [items, setItems] = useState<HydratedCartItem[]>(initialItems);
  // Tracks which cart item ID is currently updating or being removed
  const [busyId, setBusyId] = useState<number | null>(null);

  const itemsSubtotal = items.reduce(
    (sum, item) =>
      sum + item.quantity * (item.unit_price + item.back_design_fee),
    0
  );
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const hasStockIssue = items.some((i) => i.stock < i.quantity || i.stock <= 0);

  // Updates an item's quantity in state and saves it to /api/cart
  async function handleUpdateQuantity(item: HydratedCartItem, nextQty: number) {
    if (nextQty < 1 || nextQty > item.stock) return;

    const previousQty = item.quantity;
    const updated = items.map((p) =>
      p.cart_item_id === item.cart_item_id ? { ...p, quantity: nextQty } : p
    );
    setItems(updated);
    dispatchCartCount(updated.reduce((s, i) => s + i.quantity, 0));

    setBusyId(item.cart_item_id);
    try {
      const res = await fetchWithAuth('/api/cart', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cart_item_id: item.cart_item_id,
          quantity: nextQty,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };

      if (!res.ok || !json.ok) {
        alert(json.error || 'Could not update quantity.');
        const reverted = items.map((p) =>
          p.cart_item_id === item.cart_item_id
            ? { ...p, quantity: previousQty }
            : p
        );
        setItems(reverted);
        dispatchCartCount(reverted.reduce((s, i) => s + i.quantity, 0));
      }
    } catch (err) {
      console.error('Failed to update cart quantity:', err);
      alert('Network error updating quantity.');
    } finally {
      setBusyId(null);
    }
  }

  // Deletes an item from the cart via DELETE /api/cart
  async function handleRemove(cartItemId: number) {
    setBusyId(cartItemId);
    try {
      const res = await fetchWithAuth(`/api/cart?id=${cartItemId}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        alert(json.error || 'Could not remove item.');
        return;
      }

      const next = items.filter((p) => p.cart_item_id !== cartItemId);
      setItems(next);
      dispatchCartCount(next.reduce((s, i) => s + i.quantity, 0));
    } catch (err) {
      console.error('Failed to remove cart item:', err);
      alert('Network error removing item.');
    } finally {
      setBusyId(null);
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
            Shop Designs →
          </Link>
          <Link href="/orders" className="btn btn-white">
            View My Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.twoColLayout}>
      {/* Cart Items List */}
      <div className={styles.leftStack}>
        {items.map((item) => {
          const lineTotal =
            item.quantity * (item.unit_price + item.back_design_fee);
          const isBusy = busyId === item.cart_item_id;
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
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span className="badge badge-blue">
                      {formatShortDesignCode(item.front_design_code)}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-title)',
                        fontSize: 16,
                        fontWeight: 700,
                      }}
                    >
                      {item.merch_name}
                    </span>
                  </div>

                  <p className="muted-text" style={{ fontWeight: 500 }}>
                    {item.front_design_name}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 8,
                      paddingTop: 2,
                      fontSize: 12,
                      color: 'var(--gray-text)',
                    }}
                  >
                    {item.requires_size_color ? (
                      <span className={styles.tagChip}>
                        {item.size} • {item.color}
                      </span>
                    ) : null}
                    {item.back_design_code ? (
                      <span
                        className={`${styles.tagChip} ${styles.tagChipPink}`}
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
                    <p
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: 'var(--red-text)',
                      }}
                    >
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
                      disabled={isBusy || item.quantity <= 1}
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
                      disabled={isBusy || item.quantity >= item.stock}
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
                    disabled={isBusy}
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

      {/* Order Summary Sidebar */}
      <aside>
        <div className={`card card-padded ${styles.stickySummary}`}>
          <div>
            <span className="badge badge-blue">Order Summary</span>
            <h2 style={{ marginTop: 12, fontSize: 24, fontWeight: 700 }}>
              {totalUnits} {totalUnits === 1 ? 'Item' : 'Items'}
            </h2>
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
            className={
              hasStockIssue
                ? 'btn btn-pink btn-full btn-disabled'
                : 'btn btn-pink btn-full'
            }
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
