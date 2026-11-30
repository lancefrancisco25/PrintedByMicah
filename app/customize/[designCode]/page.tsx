import { Suspense } from 'react';
import Link from 'next/link';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import { formatPeso, getDesignByCode, getSchoolShortTag } from '@/lib/queries';

async function CustomizePreviewContent({
  params,
}: {
  params: Promise<{ designCode: string }>;
}) {
  const { designCode } = await params;
  const decodedCode = decodeURIComponent(designCode);
  const { design, catalogue, selection, merchTypes, dbError } =
    await getDesignByCode(decodedCode);

  if (dbError) {
    return (
      <div className="rounded-2xl border border-black bg-white p-8 text-center sticker-shadow">
        <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3 py-1 font-heading text-xs font-bold uppercase">
          Studio Notice
        </span>
        <h1 className="mt-4 font-heading text-2xl font-bold text-black">
          Unable to load design preview right now
        </h1>
        <p className="mt-2 text-sm text-[#3F3F46]">{dbError}</p>
        <div className="mt-6">
          <Link
            href="/catalogues"
            className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-2.5 font-heading text-sm font-bold text-black sticker-shadow"
          >
            ← Back to Catalogues
          </Link>
        </div>
      </div>
    );
  }

  if (!design) {
    return (
      <div className="rounded-2xl border border-black bg-white p-8 text-center sticker-shadow sm:p-12">
        <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3 py-1 font-heading text-xs font-bold uppercase">
          Design Preview
        </span>
        <h1 className="mt-4 font-heading text-3xl font-bold text-black">
          Design &ldquo;{decodedCode.toUpperCase()}&rdquo; not found
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-[#3F3F46]">
          We couldn&apos;t find an active design with that code. Browse our full
          UAAP Season 89 catalogues to pick another artwork.
        </p>
        <div className="mt-8">
          <Link
            href="/catalogues"
            className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3 font-heading text-sm font-bold text-black sticker-shadow sticker-card-hover"
          >
            ← Back to Catalogues
          </Link>
        </div>
      </div>
    );
  }

  const schoolTag = catalogue ? getSchoolShortTag(catalogue.catalogue_code) : 'UAAP S89';

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Live Design Artwork Preview */}
      <div className="lg:col-span-6">
        <div className="overflow-hidden rounded-2xl border border-black bg-white sticker-shadow">
          <div className="flex items-center justify-between border-b border-black bg-[#ADD0E4] px-5 py-3">
            <span className="font-heading text-xs font-bold tracking-wider text-black uppercase">
              {schoolTag} • {design.design_code.toUpperCase()}
            </span>
            <span className="rounded-full border border-black bg-white px-2.5 py-0.5 text-[11px] font-semibold text-black">
              Made-to-Order
            </span>
          </div>
          <SafeBrandImage
            src={design.display_image}
            alt={design.design_name}
            label={design.design_code.toUpperCase()}
            sublabel={design.design_name}
            className="aspect-square w-full p-6"
            imgClassName="p-6"
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>
      </div>

      {/* Right: Design Metadata & Phase 3 Notice */}
      <div className="flex flex-col justify-between gap-6 lg:col-span-6">
        <div className="space-y-5 rounded-2xl border border-black bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-black bg-[#FA98A5] px-3 py-1 font-heading text-xs font-bold text-black uppercase">
              Coming Soon • Phase 3 Customizer
            </span>
            {selection ? (
              <span className="rounded-full border border-black bg-[#FFF9F3] px-3 py-1 text-xs font-semibold text-black">
                {selection.selection_name}
              </span>
            ) : (
              <span className="rounded-full border border-black bg-[#FFF9F3] px-3 py-1 text-xs font-semibold text-black">
                School &amp; Generic Graphic
              </span>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-[#3F3F46] uppercase">
              {catalogue?.catalogue_name ?? 'UAAP Season 89'}
            </p>
            <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-black">
              {design.design_name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#3F3F46]">
              Available as die-cut vinyl stickers, fridge magnets, acrylic
              keyrings (optional back-to-back print), and custom tops.
              Interactive merch selection, shirt sizing/color options, and Add
              to Cart are launching in Phase 3.
            </p>
          </div>

          {merchTypes.length > 0 ? (
            <div className="space-y-2.5 border-t border-black pt-5">
              <h2 className="font-heading text-sm font-bold tracking-wide text-black uppercase">
                Supported Merch Formats
              </h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {merchTypes.map((m) => (
                  <div
                    key={m.merch_type_id}
                    className="flex items-center justify-between rounded-xl border border-black bg-[#FFF9F3] px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-heading font-bold text-black">
                        {m.merch_name}
                      </p>
                      {m.allows_back_design ? (
                        <p className="text-[11px] text-[#3F3F46]">
                          Optional back print +{formatPeso(m.back_design_fee)}
                        </p>
                      ) : null}
                    </div>
                    <span className="font-bold text-black">
                      {formatPeso(m.base_price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={
                catalogue
                  ? `/catalogues/${catalogue.catalogue_code}`
                  : '/catalogues'
              }
              className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3 font-heading text-sm font-bold text-black sticker-shadow sticker-card-hover"
            >
              <span>← Back to Catalogues</span>
            </Link>
            <Link
              href="/contact#sizing"
              className="inline-flex items-center gap-2 rounded-full border border-black bg-white px-5 py-3 font-heading text-sm font-bold text-black hover:bg-[#FFF9F3]"
            >
              <span>View Size Chart</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CustomizeDesignPage({
  params,
}: {
  params: Promise<{ designCode: string }>;
}) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-black bg-white p-12 text-center">
            <p className="font-heading text-base font-bold text-black">
              Loading design preview...
            </p>
          </div>
        }
      >
        <CustomizePreviewContent params={params} />
      </Suspense>
    </section>
  );
}
