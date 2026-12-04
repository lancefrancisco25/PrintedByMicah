import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AdminOrderDetailClient } from '@/components/AdminOrderDetailClient';
import { AdminShellNav } from '@/components/AdminShellNav';
import { loadAdminOrderDetail } from '@/lib/admin-queries';
import { requireAdminUser } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Admin Order Detail',
  description:
    'Quote shipping, verify cashless payments, and advance fulfillment.',
};

async function AdminOrderDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, auth] = await Promise.all([params, requireAdminUser()]);

  if (!auth.ok) {
    if (auth.status === 401) {
      return redirect(`/login?next=${encodeURIComponent(`/admin/orders/${id}`)}`);
    }
    return redirect('/orders?notice=admin-only');
  }

  const orderId = Number(id);
  const order =
    Number.isInteger(orderId) && orderId > 0
      ? await loadAdminOrderDetail(orderId)
      : null;

  return (
    <>
      <AdminShellNav adminEmail={auth.customer.email} />
      {!order ? (
        <div className="card card-center">
          <h2 style={{ fontSize: 24, fontWeight: 700 }}>Order not found</h2>
          <Link href="/admin" className="btn btn-pink btn-sm" style={{ marginTop: 20 }}>
            ← Back to Order Queue
          </Link>
        </div>
      ) : (
        <AdminOrderDetailClient initialOrder={order} />
      )}
    </>
  );
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <section className="container page-section">
      <Suspense
        fallback={<div className="loading-box">Loading order detail...</div>}
      >
        <AdminOrderDetailContent params={params} />
      </Suspense>
    </section>
  );
}
