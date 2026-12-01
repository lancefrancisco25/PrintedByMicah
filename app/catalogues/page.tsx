import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CataloguesExplorerClient } from '@/components/CataloguesExplorerClient';
import { getCataloguesExplorerData } from '@/lib/queries';

export const metadata: Metadata = {
  title: 'Catalogues & Designs',
  description:
    'Browse UAAP Season 89 ADMU, DLSU, UP, and UST player sheets and school graphics.',
};

async function CataloguesContent() {
  const {
    catalogues,
    selections,
    designs,
    merchTypes,
    materials,
    variations,
    dbError,
  } = await getCataloguesExplorerData();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-black pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-heading text-xs font-bold tracking-widest text-[#3F3F46] uppercase">
            UAAP Season 89 Collection
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-black sm:text-4xl">
            Catalogues &amp; Designs Explorer
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#3F3F46] sm:text-base">
            Filter by school or search by player name or design code. Click any
            selection card to view its reference sheet and order stickers,
            magnets, keyrings, or tops.
          </p>
        </div>
        <span className="self-start rounded-full border border-black bg-[#ADD0E4] px-3.5 py-1.5 font-heading text-xs font-bold text-black">
          {designs.length} Designs • {selections.length} Players
        </span>
      </div>

      {dbError ? (
        <div className="rounded-2xl border border-black bg-white p-8 text-center">
          <p className="font-heading text-lg font-bold text-black">
            Unable to read catalogues from Supabase
          </p>
          <p className="mt-2 text-sm text-[#3F3F46]">{dbError}</p>
        </div>
      ) : (
        <CataloguesExplorerClient
          catalogues={catalogues}
          selections={selections}
          designs={designs}
          merchTypes={merchTypes}
          materials={materials}
          variations={variations}
        />
      )}
    </div>
  );
}

export default function CataloguesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center font-heading text-base font-bold text-black">
          Loading UAAP catalogues...
        </div>
      }
    >
      <CataloguesContent />
    </Suspense>
  );
}
