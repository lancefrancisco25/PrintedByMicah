'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bike, MapPin, PackageCheck, Truck } from 'lucide-react';
import type { HydratedCartItem } from '@/components/CartClient';
import { formatShortDesignCode } from '@/components/SelectionConfiguratorPanel';
import type { CustomerRow } from '@/lib/auth';
import { formatPeso } from '@/lib/queries';
import { checkoutSchema, type COURIER_OPTIONS } from '@/lib/validation';
import { cn } from 'cn';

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
    subtitle: 'Same-day Metro Manila rider dispatch from Project 4, QC.',
    badge: 'Metro Manila',
    icon: 'bike',
  },
  {
    value: 'Lalamove',
    title: 'Lalamove',
    subtitle: 'Same-day courier from Project 4, QC — pin drop recommended.',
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
  const [recipientName, setRecipientName] = useState(customer.full_name);
  const [recipientPhone, setRecipientPhone] = useState(
    customer.phone_number ?? ''
  );
  const [shippingAddress, setShippingAddress] = useState(
    customer.default_address ?? ''
  );
  const [courier, setCourier] = useState<CourierOption | ''>('J&T Express');
  const [mapPinOrNotes, setMapPinOrNotes] = useState('');
  const [saveToProfile, setSaveToProfile] = useState(
    !customer.phone_number || !customer.default_address
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const itemsSubtotal = cartItems.reduce(
    (sum, item) =>
      sum + item.quantity * (item.unit_price + item.back_design_fee),
    0
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = checkoutSchema.safeParse({
      recipient_name: recipientName,
      recipient_phone: recipientPhone,
      shipping_address: shippingAddress,
      courier,
      map_pin_or_notes: mapPinOrNotes,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? 'Please check your delivery details.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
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
        setErrorMsg(json.error ?? 'Failed to place order. Please try again.');
        return;
      }

      window.dispatchEvent(new Event('pbm-cart-updated'));
      router.push(
        `/orders?placed=${encodeURIComponent(json.order_number)}`
      );
      router.refresh();
    } catch {
      setErrorMsg('Network error placing order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid grid-cols-1 gap-8 lg:grid-cols-12"
    >
      {/* Left: Delivery Details & Courier Radio Cards */}
      <div className="space-y-6 lg:col-span-7">
        {errorMsg ? (
          <div
            role="alert"
            className="rounded-xl border border-black bg-[#FA98A5]/55 px-4 py-3 text-sm font-semibold text-black"
          >
            {errorMsg}
          </div>
        ) : null}

        {/* Recipient & Address */}
        <div className="space-y-4 rounded-2xl border border-black bg-white p-6">
          <div>
            <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3 py-0.5 font-heading text-xs font-bold text-black uppercase">
              Step 1 • Recipient Details
            </span>
            <h2 className="mt-2 font-heading text-xl font-bold text-black">
              Delivery Information
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="recipient-name"
                className="mb-1.5 block font-heading text-xs font-bold tracking-wider text-black uppercase"
              >
                Recipient Full Name *
              </label>
              <input
                id="recipient-name"
                type="text"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="h-11 w-full rounded-xl border border-black bg-[#FFF9F3] px-3.5 text-sm text-black focus:bg-white focus:outline-2 focus:outline-black"
              />
            </div>

            <div>
              <label
                htmlFor="recipient-phone"
                className="mb-1.5 block font-heading text-xs font-bold tracking-wider text-black uppercase"
              >
                PH Mobile Number *
              </label>
              <input
                id="recipient-phone"
                type="tel"
                required
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="09171234567 or +639171234567"
                className="h-11 w-full rounded-xl border border-black bg-[#FFF9F3] px-3.5 text-sm text-black placeholder:text-[#3F3F46]/60 focus:bg-white focus:outline-2 focus:outline-black"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="shipping-address"
              className="mb-1.5 block font-heading text-xs font-bold tracking-wider text-black uppercase"
            >
              Complete Delivery Address *
            </label>
            <textarea
              id="shipping-address"
              rows={3}
              required
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="House/Unit #, Street, Subdivision/Barangay, City/Municipality, Province, ZIP"
              className="w-full rounded-xl border border-black bg-[#FFF9F3] p-3.5 text-sm text-black placeholder:text-[#3F3F46]/60 focus:bg-white focus:outline-2 focus:outline-black"
            />
          </div>

          <div>
            <label
              htmlFor="map-pin-notes"
              className="mb-1.5 block font-heading text-xs font-bold tracking-wider text-black uppercase"
            >
              Map Pin / Rider Notes (Optional)
            </label>
            <input
              id="map-pin-notes"
              type="text"
              value={mapPinOrNotes}
              onChange={(e) => setMapPinOrNotes(e.target.value)}
              placeholder="Landmarks, Google Maps pin link, or gate instructions for rider"
              className="h-11 w-full rounded-xl border border-black bg-[#FFF9F3] px-3.5 text-sm text-black placeholder:text-[#3F3F46]/60 focus:bg-white focus:outline-2 focus:outline-black"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs font-medium text-[#3F3F46]">
            <input
              type="checkbox"
              checked={saveToProfile}
              onChange={(e) => setSaveToProfile(e.target.checked)}
              className="h-4 w-4 rounded border-black accent-[#FA98A5]"
            />
            <span>Save mobile number &amp; address to my profile for future orders</span>
          </label>
        </div>

        {/* Courier Selection Radio Cards */}
        <div className="space-y-4 rounded-2xl border border-black bg-white p-6">
          <div>
            <span className="inline-block rounded-full border border-black bg-[#FA98A5] px-3 py-0.5 font-heading text-xs font-bold text-black uppercase">
              Step 2 • Courier Selection
            </span>
            <h2 className="mt-2 font-heading text-xl font-bold text-black">
              Choose Your Delivery Courier *
            </h2>
            <p className="text-xs text-[#3F3F46]">
              Micah will quote the exact shipping fee after reviewing your
              courier &amp; address.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Delivery courier"
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            {COURIER_CARDS.map((card) => {
              const selected = courier === card.value;
              return (
                <label
                  key={card.value}
                  className={cn(
                    'flex cursor-pointer flex-col justify-between rounded-2xl border border-black p-4 transition-all',
                    selected
                      ? 'bg-[#FA98A5]'
                      : 'bg-[#FFF9F3] hover:bg-white'
                  )}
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
                    <div className="flex items-center justify-between gap-2">
                      {card.icon === 'truck' ? (
                        <Truck className="h-5 w-5 text-black" />
                      ) : card.icon === 'bike' ? (
                        <Bike className="h-5 w-5 text-black" />
                      ) : (
                        <MapPin className="h-5 w-5 text-black" />
                      )}
                      <span className="rounded-full border border-black bg-white px-2 py-0.5 text-[10px] font-bold text-black uppercase">
                        {card.badge}
                      </span>
                    </div>
                    <p className="mt-3 font-heading text-base font-bold text-black">
                      {card.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#3F3F46]">
                      {card.subtitle}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Itemized Order Review & Place Order */}
      <aside className="lg:col-span-5">
        <div className="sticky top-24 space-y-5 rounded-2xl border border-black bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-bold text-black">
              Order Review
            </h2>
            <Link
              href="/cart"
              className="font-heading text-xs font-bold text-black underline underline-offset-4"
            >
              Edit Cart
            </Link>
          </div>

          <ul className="divide-y divide-black/15 border-y border-black/15">
            {cartItems.map((item) => {
              const lineTotal =
                item.quantity * (item.unit_price + item.back_design_fee);
              return (
                <li
                  key={item.cart_item_id}
                  className="flex items-start justify-between gap-3 py-3 text-sm"
                >
                  <div className="space-y-0.5">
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
                  <span className="shrink-0 font-bold text-black">
                    {formatPeso(lineTotal)}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-[#3F3F46]">
              <span>Items Subtotal</span>
              <span className="font-bold text-black">
                {formatPeso(itemsSubtotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#3F3F46]">
              <span>Shipping Fee ({courier || 'Select courier'})</span>
              <span className="font-medium text-black">
                Quoted after order
              </span>
            </div>
            <div className="flex justify-between border-t border-black/15 pt-2 font-heading text-lg font-bold text-black">
              <span>Initial Items Total</span>
              <span>{formatPeso(itemsSubtotal)}</span>
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl border border-black bg-[#FFF9F3] p-4 text-xs leading-relaxed text-[#3F3F46]">
            <p className="font-bold text-black">
              Made-to-Order • Cashless Only • Strictly No Rush
            </p>
            <p>
              Placing your order reserves your blank stock and sets your status
              to <strong>Awaiting Shipping Fee</strong>. Once Micah quotes your
              delivery fee, you&apos;ll have 24 hours to pay via GCash or Bank
              Transfer.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3.5 font-heading text-sm font-bold text-black disabled:opacity-60 sm:text-base"
          >
            <PackageCheck className="h-4 w-4" />
            <span>
              {submitting
                ? 'Reserving Stock & Placing Order...'
                : 'Place Delivery Order →'}
            </span>
          </button>
        </div>
      </aside>
    </form>
  );
}
