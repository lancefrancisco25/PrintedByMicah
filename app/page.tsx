import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import { getHomePageData } from '@/lib/store-queries';
import {
  formatPeso,
  getSchoolShortTag,
  type MerchTypeRow,
  type SelectionRow,
} from '@/lib/queries';
import { joinClasses } from '@/lib/utils';
import styles from './home.module.css';

export const metadata: Metadata = {
  title: 'PrintedByMicah — Affordable & Adorable UAAP Custom Merch',
  description:
    'Shop UAAP Season 89 custom stickers, magnets, acrylic keyrings, and game-day tops printed fresh near Katipunan, Manila and delivered nationwide.',
  openGraph: {
    title: 'PrintedByMicah — Affordable & Adorable UAAP Custom Merch',
    description:
      'Shop UAAP Season 89 custom stickers, magnets, acrylic keyrings, and game-day tops printed fresh near Katipunan, Manila and delivered nationwide.',
  },
};

function getSchoolCardPalette(shortTag: string): {
  bgClass: string;
  mascot: string;
} {
  switch (shortTag) {
    case 'ADMU':
      return { bgClass: styles.admuBg, mascot: 'Blue Eagles' };
    case 'DLSU':
      return { bgClass: styles.dlsuBg, mascot: 'Green Archers' };
    case 'UP':
      return { bgClass: styles.upBg, mascot: 'Fighting Maroons' };
    case 'UST':
      return { bgClass: styles.ustBg, mascot: 'Growling Tigers' };
    default:
      return { bgClass: styles.defaultBg, mascot: 'UAAP S89' };
  }
}

interface PricingTier {
  title: string;
  price: string;
  spec: string;
  bundle: string;
  surfaceClass: string;
}

function buildPricingTiers(merchTypes: MerchTypeRow[]): PricingTier[] {
  const byCode = new Map(
    merchTypes.map((m) => [m.merch_code.toLowerCase(), m])
  );

  const sticker =
    byCode.get('sticker') ??
    merchTypes.find((m) => m.merch_name.toLowerCase().includes('sticker'));
  const magnet =
    byCode.get('magnet') ??
    merchTypes.find((m) => m.merch_name.toLowerCase().includes('magnet'));
  const keyring =
    byCode.get('keyring') ??
    merchTypes.find((m) => m.merch_name.toLowerCase().includes('keyring'));
  const halter =
    byCode.get('shirt-halter') ??
    merchTypes.find((m) => m.merch_name.toLowerCase().includes('halter'));
  const tube =
    byCode.get('shirt-tube') ??
    merchTypes.find((m) => m.merch_name.toLowerCase().includes('tube'));
  const shirt =
    byCode.get('shirt-cropped') ??
    merchTypes.find((m) => m.merch_name.toLowerCase().includes('shirt'));

  const topPrice = tube?.base_price ?? halter?.base_price ?? 250;
  const topBackFee = tube?.back_design_fee ?? halter?.back_design_fee ?? 80;
  const shirtPrice = shirt?.base_price ?? 400;
  const shirtBackFee = shirt?.back_design_fee ?? 80;

  return [
    {
      title: 'Stickers',
      price: formatPeso(sticker?.base_price ?? 25),
      spec: 'Glossy die-cut • made for laptops & tumblers',
      bundle: '5 for ₱100 • 10 for ₱180',
      surfaceClass: styles.surfaceWhite,
    },
    {
      title: 'Magnets',
      price: formatPeso(magnet?.base_price ?? 35),
      spec: 'Snaps onto fridges, boards & lockers',
      bundle: '3 for ₱100',
      surfaceClass: styles.surfaceBlue,
    },
    {
      title: 'Keyrings',
      price: formatPeso(keyring?.base_price ?? 150),
      spec: '2.5" × 2.5" clear acrylic • clips to bags & keys',
      bundle: `Back-to-Back +${formatPeso(keyring?.back_design_fee ?? 30)}`,
      surfaceClass: styles.surfacePink,
    },
    {
      title: 'Tube & Halter Tops',
      price: formatPeso(topPrice),
      spec: 'Stretchable game-day fit • Free Size',
      bundle: `Optional Back Print +${formatPeso(topBackFee)}`,
      surfaceClass: styles.surfaceWhite,
    },
    {
      title: 'Cropped Round Neck',
      price: formatPeso(shirtPrice),
      spec: 'Everyday cropped tee • Sizes S–XL',
      bundle: `Optional Back Print +${formatPeso(shirtBackFee)}`,
      surfaceClass: styles.surfaceBlue,
    },
  ];
}

const PROCESS_STEPS = [
  {
    num: '01',
    title: 'Pick Your Player & Merch',
    desc: 'Open any player or school sheet, choose a design code, and turn it into stickers, magnets, keyrings, or tops.',
  },
  {
    num: '02',
    title: 'Send Your Delivery Details',
    desc: 'Enter your address and pick J&T Express, GrabExpress, or Lalamove—no payment needed yet.',
  },
  {
    num: '03',
    title: 'Get Quote & Pay Cashless',
    desc: 'Micah sends your exact courier fee, then you pay via GCash or Bank Transfer within 24 hours.',
  },
  {
    num: '04',
    title: 'Printed Fresh & Shipped',
    desc: 'Once verified, your batch is printed, packed with sturdy cardboard backing, and shipped with a tracking link.',
  },
];

async function HomeContent() {
  const {
    catalogues,
    heroSelections,
    featuredSelections,
    merchTypes,
    dbError,
  } = await getHomePageData();

  const pricingTiers = buildPricingTiers(merchTypes);
  const catalogueById = new Map(catalogues.map((c) => [c.catalogue_id, c]));

  function getSelectionHref(sel: SelectionRow): string {
    const cat = catalogueById.get(sel.catalogue_id);
    if (!cat) return '/catalogues';
    return `/catalogues/${cat.catalogue_code}?selection=${encodeURIComponent(
      sel.selection_code
    )}`;
  }

  return (
    <div>
      {dbError ? (
        <div className="alert-error" style={{ borderRadius: 0, borderLeft: 0, borderRight: 0, borderTop: 0, textAlign: 'center' }}>
          Heads up: we had trouble loading the latest designs ({dbError}). Refresh to try again.
        </div>
      ) : null}

      {/* SECTION 1: HERO */}
      <section className="section-bordered section-cream">
        <div className={joinClasses('container', styles.heroGrid)}>
          <div className={styles.heroCopy}>
            <h1 className={styles.heroTitle}>
              Affordable &amp;{' '}
              <span className={styles.heroHighlight}>Adorable</span> Game-Day
              Merch
            </h1>

            <p className={styles.heroLead}>
              Bring your UAAP Season 89 bias everywhere—from laptop stickers and
              fridge magnets to bag keyrings and game-day tops. Printed fresh to
              order near Katipunan, Manila and delivered nationwide (no pickups).
            </p>

            <div className="btn-row">
              <Link href="/catalogues" className="btn btn-pink">
                <span>Shop All Designs</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link href="/#pricing" className="btn btn-white">
                <span>Prices &amp; Sizing</span>
              </Link>
            </div>
          </div>

          <div className={joinClasses('bg-sky-grid', styles.heroShowcaseBox)}>
            <div className={styles.heroShowcaseGrid}>
              {heroSelections.length > 0
                ? heroSelections.map((sel, idx) => {
                    const cat = catalogueById.get(sel.catalogue_id);
                    const tag = cat
                      ? getSchoolShortTag(cat.catalogue_code)
                      : 'UAAP';
                    return (
                      <Link
                        key={sel.selection_id}
                        href={getSelectionHref(sel)}
                        className={styles.heroSheetCard}
                      >
                        <SafeBrandImage
                          src={sel.display_image}
                          alt={`${sel.selection_name} catalogue sheet`}
                          label={sel.selection_name}
                          className={styles.squareImg}
                          sizes="(max-width: 640px) 36vw, 220px"
                          priority={idx < 2}
                        />
                        <div className={styles.heroSheetFooter}>
                          <span className={styles.sheetName}>
                            {sel.selection_name}
                          </span>
                          <span className={styles.miniTag}>{tag}</span>
                        </div>
                      </Link>
                    );
                  })
                : Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className={styles.heroSheetCard}>
                      <SafeBrandImage
                        src={null}
                        alt="Sample UAAP merch sheet"
                        label={`UAAP S89 #${idx + 1}`}
                        className={styles.squareImg}
                      />
                    </div>
                  ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: SHOP BY SCHOOL */}
      <section className="section-bordered section-cream">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow">Pick Your Team</p>
              <h2 className="section-title">Shop by School</h2>
            </div>
            <Link href="/catalogues" className="text-link">
              See all schools →
            </Link>
          </div>

          <div className={styles.schoolGrid}>
            {catalogues.map((cat) => {
              const palette = getSchoolCardPalette(cat.shortTag);
              return (
                <Link
                  key={cat.catalogue_id}
                  href={`/catalogues/${cat.catalogue_code}`}
                  className={styles.schoolCard}
                >
                  <div>
                    {cat.banner_image ? (
                      <SafeBrandImage
                        src={cat.banner_image}
                        alt={`${cat.catalogue_name} banner`}
                        label={cat.shortTag}
                        sublabel={palette.mascot}
                        fit="cover"
                        className={styles.schoolBannerWrap}
                        sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 23vw"
                      />
                    ) : (
                      <div
                        className={joinClasses(
                          styles.schoolFallbackBox,
                          palette.bgClass
                        )}
                      >
                        <span className={styles.schoolTagLg}>
                          {cat.shortTag}
                        </span>
                        <p className={styles.schoolMascot}>{palette.mascot}</p>
                      </div>
                    )}

                    <h3 className={styles.schoolTitle}>{cat.catalogue_name}</h3>
                    <p className={styles.schoolDesc}>
                      {cat.catalogue_description ||
                        'Official UAAP Season 89 custom merchandise designs.'}
                    </p>
                  </div>

                  <div className={styles.cardFooterRow}>
                    <span
                      style={{
                        fontFamily: 'var(--font-title)',
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      Shop designs
                    </span>
                    <span className={styles.arrowBtn} aria-hidden="true">
                      →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: FEATURED PLAYER SHEETS */}
      <section className="section-bordered section-white">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow">Fan Favorites</p>
              <h2 className="section-title">Featured Player Sheets</h2>
            </div>
            <p className="muted-text" style={{ maxWidth: 360 }}>
              Each sheet packs jersey numbers, mascots, and heart edits—pick
              your favorite to print on stickers, magnets, keyrings, or tops.
            </p>
          </div>

          <div className={styles.playersGrid}>
            {featuredSelections.map((sel) => {
              const cat = catalogueById.get(sel.catalogue_id);
              const tag = cat ? getSchoolShortTag(cat.catalogue_code) : 'UAAP';
              return (
                <Link
                  key={sel.selection_id}
                  href={getSelectionHref(sel)}
                  className={styles.playerCard}
                >
                  <div className={styles.playerTopBar}>
                    <span className="badge badge-blue">{tag}</span>
                    <span className={styles.playerNumText}>
                      {sel.selection_description?.split('-')[0]?.trim() ||
                        'Season 89'}
                    </span>
                  </div>
                  <SafeBrandImage
                    src={sel.display_image}
                    alt={`${sel.selection_name} catalogue sheet`}
                    label={sel.selection_name}
                    className={styles.playerSquareWrap}
                    sizes="(max-width: 640px) 46vw, 240px"
                  />
                  <div className={styles.playerBottom}>
                    <h3 className={styles.playerName}>{sel.selection_name}</h3>
                    <div className={styles.playerMeta}>
                      <span style={{ fontWeight: 600, color: 'var(--gray-text)' }}>
                        From ₱25
                      </span>
                      <span
                        style={{
                          fontFamily: 'var(--font-title)',
                          fontWeight: 700,
                        }}
                      >
                        View &amp; Order →
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: PRICING & BUNDLES */}
      <section id="pricing" className="section-bordered section-cream">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow">Simple Pricing</p>
              <h2 className="section-title">Merch Prices &amp; Bundles</h2>
            </div>
            <Link href="/contact#sizing" className="btn btn-white btn-sm">
              Check Size Chart →
            </Link>
          </div>

          <div className={styles.pricingStrip}>
            {pricingTiers.map((tier) => (
              <div
                key={tier.title}
                className={joinClasses(styles.pricingCell, tier.surfaceClass)}
              >
                <div>
                  <h3 className={styles.tierTitle}>{tier.title}</h3>
                  <p className={styles.tierPrice}>{tier.price}</p>
                  <p className={styles.tierSpec}>{tier.spec}</p>
                </div>
                <div className={styles.tierBundleWrap}>
                  <span className={styles.bundlePill}>{tier.bundle}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: 4-STEP GUIDE */}
      <section className="section-bordered section-pink" style={{ borderBottom: 0 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <p className="eyebrow" style={{ color: 'var(--black)' }}>
                How It Works
              </p>
              <h2 className="section-title">
                From Screen to Doorstep in 4 Steps
              </h2>
            </div>
            <span className="badge badge-cream">Cashless • Delivery-Only</span>
          </div>

          <div className={styles.guideGrid}>
            {PROCESS_STEPS.map((step) => (
              <div key={step.num} className={styles.guideStep}>
                <span className={styles.stepCircle}>{step.num}</span>
                <h3 className={styles.stepHeading}>{step.title}</h3>
                <p className={styles.stepDesc}>{step.desc}</p>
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
        <div className="container page-section">
          <div className="loading-box">Loading PrintedByMicah storefront...</div>
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
