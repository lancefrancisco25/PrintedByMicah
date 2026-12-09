'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bike, MapPin, PackageCheck, Truck } from 'lucide-react';
import type { HydratedCartItem } from '@/components/CartClient';
import { formatShortDesignCode } from '@/components/SelectionConfiguratorPanel';
import type { CustomerRow } from '@/lib/auth';
import { fetchWithAuth } from '@/lib/client-fetch';
import { formatPeso } from '@/lib/queries';
import { checkoutSchema, type COURIER_OPTIONS } from '@/lib/validation';
import styles from './CartCheckout.module.css';

type CourierOption = (typeof COURIER_OPTIONS)[number];

const COURIER_CARDS: {
  value: CourierOption;
  title: string;
  subtitle: string;
  badge: string;
  icon: 'truck' | 'bike' | 'pin';
}[] = [
  {
    value: 'J&T Express',
    title: 'J&T Express',
    subtitle: 'Nationwide door-to-door parcel shipping with AWB tracking.',
    badge: 'Nationwide',
    icon: 'truck',
  },
  {
    value: 'GrabExpress',
    title: 'GrabExpress',
    subtitle:
      'Same-day Metro Manila rider delivery from near Katipunan (no pickups).',
    badge: 'Metro Manila',
    icon: 'bike',
  },
  {
    value: 'Lalamove',
    title: 'Lalamove',
    subtitle:
      'Same-day courier from near Katipunan — pin drop recommended (no pickups).',
    badge: 'Metro Manila',
    icon: 'pin',
  },
];

interface CheckoutClientProps {
  customer: CustomerRow;
  cartItems: HydratedCartItem[];
}

export function CheckoutClient({ customer, cartItems }: CheckoutClientProps) {
  const router = useRouter();

  // Form states for delivery recipient, address, and courier choice
  const [recipientName, setRecipientName] = useState(customer.full_name);
  const [recipientPhone, setRecipientPhone] = useState(
    customer.phone_number ?? ''
  );
  const [shippingAddress, setShippingAddress] = useState(
    customer.default_address ?? ''
  );
  const [courier, setCourier] = useState<CourierOption>('J&T Express');
  const [mapPinOrNotes, setMapPinOrNotes] = useState('');
  const [saveToProfile, setSaveToProfile] = useState(
    !customer.phone_number || !customer.default_address
  );
  const [submitting, setSubmitting] = useState(false);

  const itemsSubtotal = cartItems.reduce(
    (sum, item) =>
      sum + item.quantity * (item.unit_price + item.back_design_fee),
    0
  );

  // Validates delivery fields and submits the order to POST /api/orders
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = checkoutSchema.safeParse({
      recipient_name: recipientName,
      recipient_phone: recipientPhone,
      shipping_address: shippingAddress,
      courier,
      map_pin_or_notes: mapPinOrNotes,
    });

    if (!parsed.success) {
      alert(
        parsed.error.issues[0]?.message ||
          'Please check your delivery details.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetchWithAuth('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient_name: recipientName,
          recipient_phone: recipientPhone,
          shipping_address: shippingAddress,
          courier,
          map_pin_or_notes: mapPinOrNotes,
          save_to_profile: saveToProfile,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        order_number?: string;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.order_number) {
        alert(json.error || 'Failed to place order. Please try again.');
        return;
      }

      window.dispatchEvent(new Event('pbm-cart-updated'));
      router.push(`/orders?placed=${encodeURIComponent(json.order_number)}`);
      router.refresh();
    } catch (err) {
      console.error('Order checkout failed:', err);
      alert('Network error placing order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.twoColLayout}>
      {/* Left: Delivery Details & Courier Selection */}
      <div className={styles.formSections}>
        {/* Recipient & Address */}
        <div className="card card-padded form-stack">
          <div>
            <span className="badge badge-blue">Step 1 • Recipient Details</span>
            <h2 style={{ marginTop: 8, fontSize: 20, fontWeight: 700 }}>
              Delivery Information
            </h2>
          </div>

          <div className={styles.twoFieldGrid}>
            <div>
              <label htmlFor="recipient-name" className="form-label">
                Recipient Full Name *
              </label>
              <input
                id="recipient-name"
                type="text"
                required
                minLength={2}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="form-input"
              />
            </div>

            <div>
              <label htmlFor="recipient-phone" className="form-label">
                PH Mobile Number *
              </label>
              <input
                id="recipient-phone"
                type="tel"
                required
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="09171234567 or +639171234567"
                className="form-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="shipping-address" className="form-label">
              Complete Delivery Address *
            </label>
            <textarea
              id="shipping-address"
              rows={3}
              required
              minLength={10}
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="House/Unit #, Street, Subdivision/Barangay, City/Municipality, Province, ZIP"
              className="form-textarea"
            />
          </div>

          <div>
            <label htmlFor="map-pin-notes" className="form-label">
              Map Pin / Rider Notes (Optional)
            </label>
            <input
              id="map-pin-notes"
              type="text"
              value={mapPinOrNotes}
              onChange={(e) => setMapPinOrNotes(e.target.value)}
              placeholder="Landmarks, Google Maps pin link, or gate instructions for rider"
              className="form-input"
            />
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 12,
              fontWeight: 500,
              color: 'var(--gray-text)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={saveToProfile}
              onChange={(e) => setSaveToProfile(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: 'var(--pink)' }}
            />
            <span>
              Save mobile number &amp; address to my profile for future orders
            </span>
          </label>
        </div>

        {/* Courier Selection */}
        <div className="card card-padded form-stack">
          <div>
            <span className="badge badge-pink">Step 2 • Courier Selection</span>
            <h2 style={{ marginTop: 8, fontSize: 20, fontWeight: 700 }}>
              Pick Your Courier *
            </h2>
            <p className="muted-text" style={{ fontSize: 12 }}>
              Micah checks your address first so you only pay the exact courier
              rate.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Delivery courier"
            className={styles.courierGrid}
          >
            {COURIER_CARDS.map((card) => {
              const selected = courier === card.value;
              return (
                <label
                  key={card.value}
                  className={
                    selected
                      ? `${styles.courierCard} ${styles.courierCardSelected}`
                      : styles.courierCard
                  }
                >
                  <input
                    type="radio"
                    name="courier"
                    value={card.value}
                    checked={selected}
                    onChange={() => setCourier(card.value)}
                    className="sr-only"
                  />
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      {card.icon === 'truck' ? (
                        <Truck size={20} />
                      ) : card.icon === 'bike' ? (
                        <Bike size={20} />
                      ) : (
                        <MapPin size={20} />
                      )}
                      <span
                        className="badge badge-white"
                        style={{ fontSize: 10 }}
                      >
                        {card.badge}
                      </span>
                    </div>
                    <p
                      style={{
                        marginTop: 12,
                        fontFamily: 'var(--font-title)',
                        fontSize: 16,
                        fontWeight: 700,
                      }}
                    >
                      {card.title}
                    </p>
                    <p
                      style={{
                        marginTop: 4,
                        fontSize: 12,
                        lineHeight: 1.5,
                        color: 'var(--gray-text)',
                      }}
                    >
                      {card.subtitle}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Order Review & Submit */}
      <aside>
        <div className={`card card-padded ${styles.stickySummary}`}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h2 style={{ fontSize: 20, fontWeight: 700 }}>Order Review</h2>
            <Link href="/cart" className="text-link" style={{ fontSize: 12 }}>
              Edit Cart
            </Link>
          </div>

          <ul className={styles.reviewList}>
            {cartItems.map((item) => {
              const lineTotal =
                item.quantity * (item.unit_price + item.back_design_fee);
              return (
                <li key={item.cart_item_id} className={styles.reviewItem}>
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
                  <strong style={{ flexShrink: 0 }}>
                    {formatPeso(lineTotal)}
                  </strong>
                </li>
              );
            })}
          </ul>

          <div
            className={styles.summaryRows}
            style={{ border: 0, padding: 0 }}
          >
            <div className={styles.summaryLine}>
              <span style={{ color: 'var(--gray-text)' }}>Items Subtotal</span>
              <strong>{formatPeso(itemsSubtotal)}</strong>
            </div>
            <div className={styles.summaryLine}>
              <span style={{ color: 'var(--gray-text)' }}>
                Shipping Fee ({courier})
              </span>
              <span style={{ fontWeight: 600 }}>Quoted after order</span>
            </div>
            <div className={styles.totalLine}>
              <span>Items Total</span>
              <span>{formatPeso(itemsSubtotal)}</span>
            </div>
          </div>

          <div className={styles.noteBox}>
            <p
              style={{
                fontWeight: 700,
                color: 'var(--black)',
                marginBottom: 4,
              }}
            >
              No Payment Needed Yet • Strictly No Rush
            </p>
            <p>
              We hold your items right away while Micah calculates your shipping
              fee. Once you get your quote, you&apos;ll have 24 hours to pay via
              GCash or Bank Transfer.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-pink btn-full"
          >
            <PackageCheck size={16} />
            <span>{submitting ? 'Placing Order...' : 'Place Order →'}</span>
          </button>
        </div>
      </aside>
    </form>
  );
}
