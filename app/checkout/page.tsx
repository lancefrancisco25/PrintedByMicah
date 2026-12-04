import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { loadCustomerCartItems } from '@/app/cart/page';
import { CheckoutClient } from '@/components/CheckoutClient';
import { getAuthenticatedCustomer } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Delivery Checkout',
  description:
    'Choose J&T Express, GrabExpress, or Lalamove for cashless made-to-order delivery.',
};

async function CheckoutContent() {
  const { user, customer } = await getAuthenticatedCustomer();
  if (!user || !customer) {
    return redirect('/login?next=/checkout');
  }

  const cartItems = await loadCustomerCartItems(customer.customer_id);

  if (cartItems.length === 0) {
    return (
      <div className="container-xs">
        <div className="card card-center">
          <span className="badge badge-blue">Cart Empty</span>
          <h1 className="page-title" style={{ marginTop: 16 }}>
            No items to check out
          </h1>
          <p className="muted-text" style={{ marginTop: 8 }}>
            Add at least one custom design from our UAAP Season 89 catalogues
            before checking out.
          </p>
          <div style={{ marginTop: 28 }}>
            <Link href="/catalogues" className="btn btn-pink">
              Browse Catalogues →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <p className="eyebrow">Checkout • Cashless Delivery</p>
          <h1 className="page-title">Where Should We Ship?</h1>
        </div>
        <span className="badge badge-blue" style={{ alignSelf: 'flex-start' }}>
          Items Held for You
        </span>
      </div>

      <CheckoutClient customer={customer} cartItems={cartItems} />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <section className="container-md page-section">
      <Suspense
        fallback={<div className="loading-box">Preparing checkout...</div>}
      >
        <CheckoutContent />
      </Suspense>
    </section>
  );
}
