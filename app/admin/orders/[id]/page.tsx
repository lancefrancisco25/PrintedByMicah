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
  description: 'Quote shipping, verify cashless payments, and advance fulfillment.',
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
        <div className="rounded-2xl border border-black bg-white p-10 text-center">
          <h2 className="font-heading text-2xl font-bold text-black">
            Order not found
          </h2>
          <Link
            href="/admin"
            className="mt-5 inline-flex items-center rounded-full border border-black bg-[#FA98A5] px-5 py-2.5 font-heading text-sm font-bold text-black"
          >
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
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-black bg-white p-12 text-center font-heading text-base font-bold text-black">
            Loading order detail...
          </div>
        }
      >
        <AdminOrderDetailContent params={params} />
      </Suspense>
    </section>
  );
}
