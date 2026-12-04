import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CataloguesExplorerClient } from '@/components/CataloguesExplorerClient';
import { getCataloguesExplorerData } from '@/lib/store-queries';

export const metadata: Metadata = {
  title: 'Shop UAAP Designs',
  description:
    'Pick any ADMU, DLSU, UP, or UST player sheet and order custom stickers, magnets, keyrings, or tops.',
  openGraph: {
    title: 'Shop UAAP Designs | PrintedByMicah',
    description:
      'Pick any ADMU, DLSU, UP, or UST player sheet and order custom stickers, magnets, keyrings, or tops.',
  },
};

async function CataloguesContent() {
  const {
    catalogues,
    selections,
    merchTypes,
    genericCatalogueIds,
    dbError,
  } = await getCataloguesExplorerData();

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">UAAP Season 89 Collection</p>
          <h1 className="page-title">Shop UAAP Catalogues</h1>
          <p className="lead-text">
            Pick a school or search a player name below to preview their designs
            and order stickers, magnets, keyrings, or tops.
          </p>
        </div>
      </div>

      {dbError ? (
        <div className="card card-center">
          <p style={{ fontFamily: 'var(--font-title)', fontSize: 18, fontWeight: 700 }}>
            We couldn&apos;t load the shop right now
          </p>
          <p className="muted-text" style={{ marginTop: 8 }}>
            {dbError}
          </p>
        </div>
      ) : (
        <CataloguesExplorerClient
          catalogues={catalogues}
          selections={selections}
          merchTypes={merchTypes}
          genericCatalogueIds={genericCatalogueIds}
        />
      )}
    </div>
  );
}

export default function CataloguesPage() {
  return (
    <Suspense
      fallback={
        <div className="container page-section">
          <div className="loading-box">Loading UAAP catalogues...</div>
        </div>
      }
    >
      <CataloguesContent />
    </Suspense>
  );
}
