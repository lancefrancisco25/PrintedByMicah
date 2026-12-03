import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { CatalogueDetailClient } from '@/components/CatalogueDetailClient';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import { getCatalogueDetailByCode, getSchoolShortTag } from '@/lib/queries';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const tag = getSchoolShortTag(decodeURIComponent(code));
  return {
    title: `${tag} UAAP S89 Catalogue`,
    description: `Browse ${tag} UAAP Season 89 player sheets and custom stickers, magnets, keyrings, and tops.`,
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
    designs,
    merchTypes,
    materials,
    variations,
    dbError,
  } = await getCatalogueDetailByCode(decodedCode);

  if (dbError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14">
        <div className="rounded-2xl border border-black bg-white p-8 text-center">
          <h1 className="font-heading text-2xl font-bold text-black">
            Unable to load catalogue
          </h1>
          <p className="mt-2 text-sm text-[#3F3F46]">{dbError}</p>
          <div className="mt-6">
            <Link
              href="/catalogues"
              className="inline-flex items-center rounded-full border border-black bg-[#FA98A5] px-5 py-2.5 font-heading text-sm font-bold text-black"
            >
              ← All Catalogues
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!catalogue) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-black bg-white p-10">
          <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3 py-1 font-heading text-xs font-bold text-black uppercase">
            Catalogue Not Found
          </span>
          <h1 className="mt-4 font-heading text-3xl font-bold text-black">
            We couldn&apos;t find &ldquo;{decodedCode}&rdquo;
          </h1>
          <p className="mt-2 text-sm text-[#3F3F46]">
            Head back to shop all ADMU, DLSU, UP, and UST Season 89 sheets.
          </p>
          <div className="mt-7">
            <Link
              href="/catalogues"
              className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3 font-heading text-sm font-bold text-black"
            >
              ← Back to Catalogues
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const shortTag = getSchoolShortTag(catalogue.catalogue_code);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mb-8 rounded-2xl border border-black bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/catalogues"
            className="inline-flex items-center gap-1.5 rounded-full border border-black bg-[#FFF9F3] px-3.5 py-1.5 font-heading text-xs font-bold text-black hover:bg-[#ADD0E4]/45"
          >
            ← All Catalogues
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div
            className={
              catalogue.banner_image
                ? 'flex flex-col gap-2 lg:col-span-7'
                : 'flex flex-col gap-2 lg:col-span-12'
            }
          >
            <span className="w-fit rounded-full border border-black bg-[#FA98A5] px-3 py-0.5 font-heading text-xs font-bold text-black uppercase">
              {shortTag} • UAAP Season 89
            </span>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-black sm:text-4xl">
              {catalogue.catalogue_name}
            </h1>
            {catalogue.catalogue_description ? (
              <p className="max-w-2xl text-sm leading-relaxed text-[#3F3F46] sm:text-base">
                {catalogue.catalogue_description}
              </p>
            ) : null}
          </div>

          {catalogue.banner_image ? (
            <div className="lg:col-span-5">
              <SafeBrandImage
                src={catalogue.banner_image}
                alt={`${catalogue.catalogue_name} banner`}
                label={shortTag}
                fit="cover"
                priority
                className="aspect-[16/9] w-full rounded-xl border border-black"
                sizes="(max-width: 1024px) 92vw, 38vw"
              />
            </div>
          ) : null}
        </div>
      </div>

      <CatalogueDetailClient
        catalogue={catalogue}
        selections={selections}
        designs={designs}
        merchTypes={merchTypes}
        materials={materials}
        variations={variations}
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
        <div className="mx-auto max-w-7xl px-4 py-16 text-center font-heading text-base font-bold text-black">
          Loading school catalogue...
        </div>
      }
    >
      <CatalogueDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
