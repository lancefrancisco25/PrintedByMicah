import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { AdminOrderQueueClient } from '@/components/AdminOrderQueueClient';
import { AdminShellNav } from '@/components/AdminShellNav';
import { loadAdminOrderQueueData } from '@/lib/admin-queries';
import { requireAdminUser } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Admin Order Queue',
  description: 'Manage PrintedByMicah shipping quotes, payment verifications, production status, and dispatches.',
};

async function AdminQueueContent() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    if (auth.status === 401) return redirect('/login?next=/admin');
    return redirect('/orders?notice=admin-only');
  }

  const queueData = await loadAdminOrderQueueData();

  return (
    <>
      <AdminShellNav adminEmail={auth.customer.email} />
      <AdminOrderQueueClient data={queueData} />
    </>
  );
}

export default function AdminPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-black bg-white p-12 text-center font-heading text-base font-bold text-black">
            Loading admin order queue...
          </div>
        }
      >
        <AdminQueueContent />
      </Suspense>
    </section>
  );
}
