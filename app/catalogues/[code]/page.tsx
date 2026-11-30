import { Suspense } from 'react';
import Link from 'next/link';
import { CatalogueDetailClient } from '@/components/CatalogueDetailClient';
import { getCatalogueDetailByCode, getSchoolShortTag } from '@/lib/queries';

async function CatalogueDetailContent({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const decodedCode = decodeURIComponent(code);
  const { catalogue, selections, designs, merchTypes, dbError } =
    await getCatalogueDetailByCode(decodedCode);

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
        <div className="rounded-2xl border border-black bg-white p-10 sticker-shadow">
          <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3 py-1 font-heading text-xs font-bold text-black uppercase">
            Catalogue Not Found
          </span>
          <h1 className="mt-4 font-heading text-3xl font-bold text-black">
            We couldn&apos;t find &ldquo;{decodedCode}&rdquo;
          </h1>
          <p className="mt-2 text-sm text-[#3F3F46]">
            Return to the main Catalogues Explorer to browse ADMU, DLSU, UP, and
            UST Season 89 designs.
          </p>
          <div className="mt-7">
            <Link
              href="/catalogues"
              className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3 font-heading text-sm font-bold text-black sticker-shadow"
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
          <span className="rounded-full border border-black bg-[#ADD0E4] px-3.5 py-1 font-heading text-xs font-bold text-black">
            {selections.length} Players • {designs.length} Designs
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-2">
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
      </div>

      <CatalogueDetailClient
        catalogue={catalogue}
        selections={selections}
        designs={designs}
        merchTypes={merchTypes}
      />
    </div>
  );
}

export default function CatalogueDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center font-heading text-base font-bold text-black">
          Loading school catalogue...
        </div>
      }
    >
      <CatalogueDetailContent params={params} />
    </Suspense>
  );
}
