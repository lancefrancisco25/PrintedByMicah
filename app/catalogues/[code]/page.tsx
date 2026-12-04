import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { CatalogueDetailClient } from '@/components/CatalogueDetailClient';
import styles from '@/components/Catalogues.module.css';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import { getSchoolShortTag } from '@/lib/queries';
import { getCatalogueDetailByCode } from '@/lib/store-queries';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const tag = getSchoolShortTag(decodeURIComponent(code));
  const title = `${tag} UAAP S89 Catalogue`;
  const description = `Browse ${tag} UAAP Season 89 player sheets and custom stickers, magnets, keyrings, and tops.`;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | PrintedByMicah`,
      description,
    },
  };
}

async function CatalogueDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ selection?: string; design?: string }>;
}) {
  const [{ code }, resolvedSearch] = await Promise.all([params, searchParams]);
  const decodedCode = decodeURIComponent(code);
  const {
    catalogue,
    selections,
    merchTypes,
    hasGenericDesigns,
    dbError,
  } = await getCatalogueDetailByCode(decodedCode);

  if (dbError) {
    return (
      <div className="container-sm page-section">
        <div className="card card-center">
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>
            Unable to load catalogue
          </h1>
          <p className="muted-text" style={{ marginTop: 8 }}>
            {dbError}
          </p>
          <div style={{ marginTop: 24 }}>
            <Link href="/catalogues" className="btn btn-pink">
              ← All Catalogues
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!catalogue) {
    return (
      <div className="container-xs page-section">
        <div className="card card-center">
          <span className="badge badge-blue">Catalogue Not Found</span>
          <h1 className="page-title" style={{ marginTop: 16 }}>
            We couldn&apos;t find &ldquo;{decodedCode}&rdquo;
          </h1>
          <p className="muted-text" style={{ marginTop: 8 }}>
            Head back to shop all ADMU, DLSU, UP, and UST Season 89 sheets.
          </p>
          <div style={{ marginTop: 28 }}>
            <Link href="/catalogues" className="btn btn-pink">
              ← Back to Catalogues
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const shortTag = getSchoolShortTag(catalogue.catalogue_code);

  return (
    <div className="container page-section">
      <div className={styles.detailHeaderCard}>
        <Link href="/catalogues" className="btn btn-white btn-sm">
          ← All Catalogues
        </Link>

        <div
          className={styles.detailHeaderGrid}
          style={!catalogue.banner_image ? { gridTemplateColumns: '1fr' } : undefined}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span className="badge badge-pink" style={{ width: 'fit-content' }}>
              {shortTag} • UAAP Season 89
            </span>
            <h1 className="page-title">{catalogue.catalogue_name}</h1>
            {catalogue.catalogue_description ? (
              <p className="lead-text" style={{ marginTop: 0 }}>
                {catalogue.catalogue_description}
              </p>
            ) : null}
          </div>

          {catalogue.banner_image ? (
            <SafeBrandImage
              src={catalogue.banner_image}
              alt={`${catalogue.catalogue_name} banner`}
              label={shortTag}
              fit="cover"
              priority
              className={styles.detailBannerWrap}
              sizes="(max-width: 1024px) 92vw, 38vw"
            />
          ) : null}
        </div>
      </div>

      <CatalogueDetailClient
        catalogue={catalogue}
        selections={selections}
        merchTypes={merchTypes}
        hasGenericDesigns={hasGenericDesigns}
        initialSelectionCode={resolvedSearch.selection ?? null}
        initialDesignCode={resolvedSearch.design ?? null}
      />
    </div>
  );
}

export default function CatalogueDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ selection?: string; design?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="container page-section">
          <div className="loading-box">Loading school catalogue...</div>
        </div>
      }
    >
      <CatalogueDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
