import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getDesignRedirectTarget } from '@/lib/store-queries';

async function CustomizeRedirect({
  params,
}: {
  params: Promise<{ designCode: string }>;
}) {
  const { designCode } = await params;
  const decodedCode = decodeURIComponent(designCode);
  const target = await getDesignRedirectTarget(decodedCode);

  if (target.found && target.catalogueCode) {
    const query = new URLSearchParams();
    if (target.selectionCode) {
      query.set('selection', target.selectionCode);
    }
    query.set('design', target.designCode);
    return redirect(`/catalogues/${target.catalogueCode}?${query.toString()}`);
  }

  return redirect('/catalogues');
}

export default function CustomizeDesignPage({
  params,
}: {
  params: Promise<{ designCode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="container-sm page-section">
          <div className="loading-box">Opening catalogue...</div>
        </div>
      }
    >
      <CustomizeRedirect params={params} />
    </Suspense>
  );
}
