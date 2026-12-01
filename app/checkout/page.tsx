import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { loadCustomerCartItems } from '@/app/cart/page';
import { CheckoutClient } from '@/components/CheckoutClient';
import { getAuthenticatedCustomer } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Delivery Checkout',
  description: 'Choose J&T Express, GrabExpress, or Lalamove for cashless made-to-order delivery.',
};

async function CheckoutContent() {
  const { user, customer } = await getAuthenticatedCustomer();
  if (!user || !customer) {
    return redirect('/login?next=/checkout');
  }

  const cartItems = await loadCustomerCartItems(customer.customer_id);

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-black bg-white p-10 text-center">
        <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3 py-1 font-heading text-xs font-bold text-black uppercase">
          Cart Empty
        </span>
        <h1 className="mt-4 font-heading text-3xl font-bold text-black">
          No items to check out
        </h1>
        <p className="mt-2 text-sm text-[#3F3F46]">
          Add at least one custom design from our UAAP Season 89 catalogues
          before checking out.
        </p>
        <div className="mt-7">
          <Link
            href="/catalogues"
            className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3 font-heading text-sm font-bold text-black"
          >
            Browse Catalogues →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-black pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-heading text-xs font-bold tracking-widest text-[#3F3F46] uppercase">
            Delivery-Only • Cashless Checkout
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-black sm:text-4xl">
            Delivery &amp; Courier Details
          </h1>
        </div>
        <span className="self-start rounded-full border border-black bg-[#ADD0E4] px-3.5 py-1.5 font-heading text-xs font-bold text-black">
          Atomic Stock Reservation
        </span>
      </div>

      <CheckoutClient customer={customer} cartItems={cartItems} />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-black bg-white p-12 text-center font-heading text-base font-bold text-black">
            Preparing checkout...
          </div>
        }
      >
        <CheckoutContent />
      </Suspense>
    </section>
  );
}
