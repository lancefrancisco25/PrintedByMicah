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

// Loads active schools, player sheets, and merch pricing from Supabase
async function CataloguesContent() {
  const { catalogues, selections, merchTypes, genericCatalogueIds } =
    await getCataloguesExplorerData();

  if (!catalogues) return null;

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

      <CataloguesExplorerClient
        catalogues={catalogues}
        selections={selections}
        merchTypes={merchTypes}
        genericCatalogueIds={genericCatalogueIds}
      />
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
