import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getDesignRedirectTarget } from '@/lib/queries';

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
        <div className="mx-auto max-w-4xl px-4 py-16 text-center font-heading text-base font-bold text-black">
          Opening catalogue...
        </div>
      }
    >
      <CustomizeRedirect params={params} />
    </Suspense>
  );
}
