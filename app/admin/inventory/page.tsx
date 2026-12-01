import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { AdminInventoryClient } from '@/components/AdminInventoryClient';
import { AdminShellNav } from '@/components/AdminShellNav';
import { loadAdminInventoryData } from '@/lib/admin-queries';
import { requireAdminUser } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Admin Inventory & Catalogues',
  description: 'Manage raw blank material stock and toggle active catalogues or designs.',
};

async function AdminInventoryContent() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    if (auth.status === 401) return redirect('/login?next=/admin/inventory');
    return redirect('/orders?notice=admin-only');
  }

  const data = await loadAdminInventoryData();

  return (
    <>
      <AdminShellNav adminEmail={auth.customer.email} />
      <AdminInventoryClient initialData={data} />
    </>
  );
}

export default function AdminInventoryPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-black bg-white p-12 text-center font-heading text-base font-bold text-black">
            Loading inventory &amp; catalogues...
          </div>
        }
      >
        <AdminInventoryContent />
      </Suspense>
    </section>
  );
}
