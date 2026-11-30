import { Suspense } from 'react';
import Link from 'next/link';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import {
  formatPeso,
  getHomePageData,
  getSchoolShortTag,
  type MerchTypeRow,
} from '@/lib/queries';

function getSchoolCardPalette(shortTag: string): {
  bg: string;
  mascot: string;
} {
  switch (shortTag) {
    case 'ADMU':
      return { bg: 'bg-[#ADD0E4]', mascot: 'Blue Eagles' };
    case 'DLSU':
      return { bg: 'bg-[#CDE8D5]', mascot: 'Green Archers' };
    case 'UP':
      return { bg: 'bg-[#F7C7CE]', mascot: 'Fighting Maroons' };
    case 'UST':
      return { bg: 'bg-[#FBE39B]', mascot: 'Growling Tigers' };
    default:
      return { bg: 'bg-[#FFF9F3]', mascot: 'UAAP S89' };
  }
}

interface PricingTier {
  title: string;
  price: string;
  spec: string;
  bundle: string;
  surface: string;
}

function buildPricingTiers(merchTypes: MerchTypeRow[]): PricingTier[] {
  const byCode = new Map(merchTypes.map((m) => [m.merch_code.toLowerCase(), m]));

  const sticker = byCode.get('sticker') ?? merchTypes.find((m) => m.merch_name.toLowerCase().includes('sticker'));
  const magnet = byCode.get('magnet') ?? merchTypes.find((m) => m.merch_name.toLowerCase().includes('magnet'));
  const keyring = byCode.get('keyring') ?? merchTypes.find((m) => m.merch_name.toLowerCase().includes('keyring'));
  const halter = byCode.get('halter_top') ?? merchTypes.find((m) => m.merch_name.toLowerCase().includes('halter'));
  const tube = byCode.get('tube_top') ?? merchTypes.find((m) => m.merch_name.toLowerCase().includes('tube'));
  const shirt = byCode.get('round_neck_shirt') ?? merchTypes.find((m) => m.merch_name.toLowerCase().includes('shirt'));

  const topPrice = tube?.base_price ?? halter?.base_price ?? 250;
  const topBackFee = tube?.back_design_fee ?? halter?.back_design_fee ?? 80;
  const shirtPrice = shirt?.base_price ?? 400;
  const shirtBackFee = shirt?.back_design_fee ?? 80;

  return [
    {
      title: 'Stickers',
      price: formatPeso(sticker?.base_price ?? 25),
      spec: 'Die-cut vinyl • each',
      bundle: '5 for ₱100 • 10 for ₱180',
      surface: 'bg-white',
    },
    {
      title: 'Magnets',
      price: formatPeso(magnet?.base_price ?? 35),
      spec: 'Fridge magnet • each',
      bundle: '3 for ₱100',
      surface: 'bg-[#ADD0E4]/45',
    },
    {
      title: 'Keyrings',
      price: formatPeso(keyring?.base_price ?? 150),
      spec: 'Acrylic 2.5" × 2.5" • each',
      bundle: `Back-to-Back +${formatPeso(keyring?.back_design_fee ?? 30)}`,
      surface: 'bg-[#FA98A5]/55',
    },
    {
      title: 'Tube & Halter Tops',
      price: formatPeso(topPrice),
      spec: 'Free Size • each',
      bundle: `Optional Back Print +${formatPeso(topBackFee)}`,
      surface: 'bg-white',
    },
    {
      title: 'Cropped Round Neck',
      price: formatPeso(shirtPrice),
      spec: 'Sizes S–XL • each',
      bundle: `Optional Back Print +${formatPeso(shirtBackFee)}`,
      surface: 'bg-[#ADD0E4]/45',
    },
  ];
}

const PROCESS_STEPS = [
  {
    num: '01',
    title: 'Browse & Customize',
    desc: 'Pick your UAAP Season 89 player or school graphic, then choose stickers, magnets, keyrings, or tops.',
  },
  {
    num: '02',
    title: 'Place Delivery Order',
    desc: 'Enter your recipient details and select J&T Express, GrabExpress, or Lalamove at checkout.',
  },
  {
    num: '03',
    title: 'Quote & Pay Cashless',
    desc: 'Micah quotes your exact courier fee and sends cashless GCash or Bank Transfer payment details.',
  },
  {
    num: '04',
    title: 'Made-to-Order & Track',
    desc: 'Once paid, your merch is printed, packed in cardboard-backed pouches, and shipped with tracking.',
  },
];

async function HomeContent() {
  const {
    catalogues,
    heroDesigns,
    featuredDesigns,
    merchTypes,
    totalDesigns,
    totalSelections,
    dbError,
  } = await getHomePageData();

  const pricingTiers = buildPricingTiers(merchTypes);
  const catalogueById = new Map(catalogues.map((c) => [c.catalogue_id, c]));

  return (
    <div className="w-full">
      {dbError ? (
        <div className="border-b border-black bg-[#FA98A5]/45 px-4 py-3 text-center text-xs font-semibold text-black">
          Live Supabase read notice: {dbError}. Run{' '}
          <code className="rounded bg-white px-1.5 py-0.5 font-mono">
            supabase/grants.sql
          </code>{' '}
          in your Supabase SQL Editor to enable public catalogue reads.
        </div>
      ) : null}

      {/* SECTION 1: EDITORIAL HERO */}
      <section className="border-b border-black bg-[#FFF9F3]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          {/* Left Copy */}
          <div className="space-y-6 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-heading text-xs font-bold tracking-widest text-[#3F3F46] uppercase">
                Student-Run • Quezon City • Est. 2025
              </span>
              <span className="inline-flex items-center rounded-full border border-black bg-[#ADD0E4] px-3 py-0.5 font-heading text-xs font-bold text-black">
                Strictly No Rush • Made to Order
              </span>
            </div>

            <h1 className="font-heading text-4xl leading-[1.08] font-bold tracking-tight text-black sm:text-5xl lg:text-[3.5rem]">
              Affordable &amp;{' '}
              <span className="inline-block rounded-full border border-black bg-[#FA98A5] px-4 py-0.5">
                Adorable
              </span>{' '}
              Custom Merch
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#3F3F46] sm:text-lg">
              Made-to-order UAAP Season 89 jersey stickers, fridge magnets,
              acrylic keyrings, and custom tops. Crafted in small batches —
              cashless &amp; delivery-only nationwide.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href="/catalogues"
                className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3.5 font-heading text-sm font-bold text-black sticker-shadow sticker-card-hover sm:text-base"
              >
                <span>Browse Catalogues</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/#pricing"
                className="inline-flex items-center gap-2 rounded-full border border-black bg-white px-6 py-3.5 font-heading text-sm font-bold text-black transition-colors hover:bg-[#ADD0E4]/40 sm:text-base"
              >
                <span>Pricing &amp; Sizing</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-3 border-t border-black pt-5 sm:max-w-md">
              <div>
                <p className="font-heading text-xl font-bold text-black sm:text-2xl">
                  {totalDesigns || '432'}
                </p>
                <p className="text-xs font-medium text-[#3F3F46]">
                  Live Designs
                </p>
              </div>
              <div>
                <p className="font-heading text-xl font-bold text-black sm:text-2xl">
                  {totalSelections || '67'}
                </p>
                <p className="text-xs font-medium text-[#3F3F46]">
                  UAAP Players
                </p>
              </div>
              <div>
                <p className="font-heading text-xl font-bold text-black sm:text-2xl">
                  ₱25+
                </p>
                <p className="text-xs font-medium text-[#3F3F46]">
                  Starting Price
                </p>
              </div>
            </div>
          </div>

          {/* Right Curated Live Visual Showcase */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl border border-black bg-sky-grid p-5 sticker-shadow sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="rounded-full border border-black bg-white px-3 py-1 font-heading text-xs font-bold text-black uppercase">
                  UAAP Season 89 Preview
                </span>
                <span className="rounded-full border border-black bg-[#FA98A5] px-3 py-1 font-heading text-xs font-bold text-black">
                  4 Schools • Live DB
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                {heroDesigns.length > 0
                  ? heroDesigns.map((design, idx) => {
                      const cat = catalogueById.get(design.catalogue_id);
                      const tag = cat
                        ? getSchoolShortTag(cat.catalogue_code)
                        : 'UAAP';
                      return (
                        <Link
                          key={design.design_id}
                          href={`/customize/${design.design_code}`}
                          className={`group overflow-hidden rounded-2xl border border-black bg-white p-2.5 sticker-card-hover ${
                            idx % 2 === 1 ? 'sm:translate-y-2' : ''
                          }`}
                        >
                          <SafeBrandImage
                            src={design.display_image}
                            alt={design.design_name}
                            label={design.design_code.toUpperCase()}
                            className="aspect-square w-full rounded-xl border border-black/15"
                            imgClassName="p-2 transition-transform duration-200 group-hover:scale-105"
                            priority={idx < 2}
                            sizes="(max-width: 768px) 44vw, 22vw"
                          />
                          <div className="mt-2 flex items-center justify-between gap-2 px-1">
                            <span className="truncate font-heading text-xs font-bold text-black">
                              {design.design_name}
                            </span>
                            <span className="shrink-0 rounded-full border border-black bg-[#FFF9F3] px-2 py-0.5 text-[10px] font-bold text-black">
                              {tag}
                            </span>
                          </div>
                        </Link>
                      );
                    })
                  : Array.from({ length: 4 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="overflow-hidden rounded-2xl border border-black bg-white p-2.5"
                      >
                        <SafeBrandImage
                          src={null}
                          alt="Sample UAAP merch preview"
                          label={`UAAP S89 #${idx + 1}`}
                          className="aspect-square w-full rounded-xl"
                        />
                      </div>
                    ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: FEATURED SCHOOL CATALOGUES (LIVE FROM SUPABASE) */}
      <section className="border-b border-black bg-[#FFF9F3] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-heading text-xs font-bold tracking-widest text-[#3F3F46] uppercase">
                Pick Your Team
              </p>
              <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight text-black sm:text-4xl">
                Featured UAAP Catalogues
              </h2>
            </div>
            <Link
              href="/catalogues"
              className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-black underline underline-offset-4 hover:text-[#3F3F46]"
            >
              <span>Explore all catalogues</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {catalogues.map((cat) => {
              const palette = getSchoolCardPalette(cat.shortTag);
              return (
                <Link
                  key={cat.catalogue_id}
                  href={`/catalogues/${cat.catalogue_code}`}
                  className="group flex flex-col justify-between rounded-2xl border border-black bg-white p-5 sticker-card-hover"
                >
                  <div>
                    <div
                      className={`flex h-28 items-center justify-center rounded-xl border border-black ${palette.bg} px-4 text-center`}
                    >
                      <div>
                        <span className="font-heading text-2xl font-bold tracking-tight text-black">
                          {cat.shortTag}
                        </span>
                        <p className="text-xs font-semibold text-black/80">
                          {palette.mascot}
                        </p>
                      </div>
                    </div>

                    <h3 className="mt-4 font-heading text-lg font-bold text-black">
                      {cat.catalogue_name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#3F3F46]">
                      {cat.catalogue_description ||
                        'Official UAAP Season 89 custom merchandise designs.'}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-black/15 pt-3.5">
                    <span className="font-heading text-xs font-bold text-black">
                      {cat.designCount} designs • {cat.selectionCount} players
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black bg-[#FFF9F3] text-sm font-bold text-black transition-colors group-hover:bg-[#FA98A5]">
                      →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: FEATURED DESIGNS PREVIEW (LIVE FROM SUPABASE) */}
      <section className="border-b border-black bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-heading text-xs font-bold tracking-widest text-[#3F3F46] uppercase">
                Fresh Off The Sticker Sheet
              </p>
              <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight text-black sm:text-4xl">
                Featured Designs
              </h2>
            </div>
            <p className="max-w-sm text-sm text-[#3F3F46]">
              Every design works as a vinyl sticker, fridge magnet, acrylic
              keyring, or custom shirt print.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5">
            {featuredDesigns.map((design) => {
              const cat = catalogueById.get(design.catalogue_id);
              const tag = cat ? getSchoolShortTag(cat.catalogue_code) : 'UAAP';
              return (
                <Link
                  key={design.design_id}
                  href={`/customize/${design.design_code}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-black bg-[#FFF9F3] sticker-card-hover"
                >
                  <div className="flex items-center justify-between border-b border-black bg-white px-3 py-2">
                    <span className="rounded-full border border-black bg-[#ADD0E4] px-2 py-0.5 font-heading text-[11px] font-bold text-black uppercase">
                      {design.design_code}
                    </span>
                    <span className="text-[11px] font-bold text-[#3F3F46]">
                      {tag}
                    </span>
                  </div>
                  <SafeBrandImage
                    src={design.display_image}
                    alt={design.design_name}
                    label={design.design_code.toUpperCase()}
                    className="aspect-square w-full"
                    imgClassName="p-3 transition-transform duration-200 group-hover:scale-105"
                    sizes="(max-width: 640px) 48vw, 24vw"
                  />
                  <div className="flex flex-1 flex-col justify-between border-t border-black bg-white p-3.5">
                    <h3 className="line-clamp-1 font-heading text-sm font-bold text-black">
                      {design.design_name}
                    </h3>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#3F3F46]">
                        From ₱25
                      </span>
                      <span className="font-heading font-bold text-black group-hover:underline">
                        View →
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: TRANSPARENT PRICING & BUNDLES STRIP */}
      <section
        id="pricing"
        className="border-b border-black bg-[#FFF9F3] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-heading text-xs font-bold tracking-widest text-[#3F3F46] uppercase">
                No Surprises
              </p>
              <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight text-black sm:text-4xl">
                Transparent Pricing &amp; Bundles
              </h2>
            </div>
            <Link
              href="/contact#sizing"
              className="inline-flex items-center gap-1.5 rounded-full border border-black bg-white px-4 py-2 font-heading text-xs font-bold text-black hover:bg-[#ADD0E4]/40"
            >
              <span>See Size Chart &amp; Specs →</span>
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 divide-y divide-black overflow-hidden rounded-2xl border border-black bg-white sticker-shadow md:grid-cols-5 md:divide-x md:divide-y-0">
            {pricingTiers.map((tier) => (
              <div
                key={tier.title}
                className={`flex flex-col justify-between p-5 sm:p-6 ${tier.surface}`}
              >
                <div>
                  <h3 className="font-heading text-sm font-bold tracking-wide text-black uppercase">
                    {tier.title}
                  </h3>
                  <p className="mt-3 font-heading text-3xl font-bold text-black">
                    {tier.price}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#3F3F46]">
                    {tier.spec}
                  </p>
                </div>
                <div className="mt-5 border-t border-black/20 pt-3">
                  <span className="inline-block rounded-full border border-black bg-white px-2.5 py-1 text-[11px] font-bold text-black">
                    {tier.bundle}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: 4-STEP MADE-TO-ORDER GUIDE */}
      <section className="bg-[#FA98A5] py-14 text-black sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-heading text-xs font-bold tracking-widest text-black uppercase">
                How It Works
              </p>
              <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight text-black sm:text-4xl">
                4-Step Made-to-Order Guide
              </h2>
            </div>
            <span className="inline-block self-start rounded-full border border-black bg-[#FFF9F3] px-3.5 py-1 font-heading text-xs font-bold text-black">
              Cashless • Delivery-Only
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 divide-y divide-black overflow-hidden rounded-2xl border border-black bg-[#FFF9F3] md:grid-cols-4 md:divide-x md:divide-y-0">
            {PROCESS_STEPS.map((step) => (
              <div key={step.num} className="p-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black bg-[#ADD0E4] font-heading text-sm font-bold text-black">
                  {step.num}
                </span>
                <h3 className="mt-4 font-heading text-lg font-bold text-black">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#3F3F46]">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center font-heading text-base font-bold text-black">
          Loading PrintedByMicah storefront...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
