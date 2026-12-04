import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { AdminInventoryClient } from '@/components/AdminInventoryClient';
import { AdminShellNav } from '@/components/AdminShellNav';
import { loadAdminInventoryData } from '@/lib/admin-queries';
import { requireAdminUser } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Admin Inventory & Catalogues',
  description:
    'Manage raw blank material stock and toggle active catalogues or designs.',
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
    <section className="container page-section">
      <Suspense
        fallback={
          <div className="loading-box">Loading inventory &amp; catalogues...</div>
        }
      >
        <AdminInventoryContent />
      </Suspense>
    </section>
  );
}
