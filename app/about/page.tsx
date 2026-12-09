import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { joinClasses } from '@/lib/utils';
import styles from './about.module.css'


export const metadata: Metadata = {
  title: 'About Us',
  description:
    'How PrintedByMicah went from a 4-hour NIKI concert sticker swap project to making UAAP Season 89 fan merch near Katipunan, Manila.',
  openGraph: {
    title: 'About PrintedByMicah',
    description:
      'How PrintedByMicah went from a 4-hour NIKI concert sticker swap project to making UAAP Season 89 fan merch near Katipunan, Manila.',
  },
};

const TIMELINE_MILESTONES = [
  {
    step: 'Chapter 01',
    title: '4 Hours of NIKI Concert Swaps',
    body: 'It started with concert freebies. While listening to NIKI, Micah spent four hours illustrating her very first sticker sheet. Friends and fellow fans asked to buy a set that same day—and PrintedByMicah was born.',
    accentClass: styles.accentBlue,
  },
  {
    step: 'Chapter 02',
    title: 'Dog Stickers & The 16K-Engagement UAAP Post',
    body: 'After making dog stickers inspired by her own pup, a UAAP fan suggested jersey designs since none existed yet. Her first UAAP post blew up on X with over 16,000 engagements.',
    accentClass: styles.accentPink,
  },
  {
    step: 'Chapter 03',
    title: 'Better Packaging, More Merch Styles',
    body: 'What began wrapped in scratch paper now ships in cardboard-backed pouches across the Philippines—from die-cut stickers and fridge magnets to 2.5" acrylic keyrings and game-day tops.',
    accentClass: styles.accentCream,
  },
];

export default function AboutPage() {
  return (
    <div>
      {/* Header Band */}
      <section className="section-bordered section-cream">
        <div className={joinClasses('container-md', styles.heroGrid)}>
          <div>
            <h1 className={styles.heroTitle}>How PrintedByMicah Started</h1>
            <p className={styles.heroDesc}>
              What started as four hours making concert swap stickers is now a
              student-run studio printing affordable, adorable UAAP Season 89
              fan merch shipped nationwide.
            </p>
          </div>

          <div className={styles.logoBox}>
            <div className={styles.logoInner}>
              <Image
                src="/images/logo/logo-combination.png"
                alt="PrintedByMicah Est. 2025 — Affordable and Adorable"
                fill
                sizes="224px"
                style={{ objectFit: 'contain' }}
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {/* Origin Story Timeline */}
      <section className="section-bordered section-white">
        <div className="container-md">
          <div style={{ marginBottom: 32 }}>
            <p className="eyebrow">How It All Started</p>
            <h2 className="section-title">From Concert Swaps to Game-Day Merch</h2>
          </div>

          <div className={styles.timelineGrid}>
            {TIMELINE_MILESTONES.map((item) => (
              <article key={item.step} className={styles.timelineCard}>
                <div
                  className={joinClasses(styles.cardHeaderBar, item.accentClass)}
                >
                  <span className="eyebrow" style={{ color: 'var(--black)' }}>
                    {item.step}
                  </span>
                </div>
                <div className={styles.cardBody}>
                  <h3 className={styles.cardTitle}>{item.title}</h3>
                  <p className={styles.cardText}>{item.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="section-bordered section-cream">
        <div className={joinClasses('container-md', styles.twoCol)}>
          <div className={styles.statementCard}>
            <div className={joinClasses(styles.statementHeader, styles.accentBlue)}>
              <h2 style={{ fontSize: 20, fontWeight: 700 }}>Our Mission</h2>
            </div>
            <div className={styles.statementBody}>
              <p>
                To keep fan merch genuinely{' '}
                <strong style={{ color: 'var(--black)' }}>
                  affordable and adorable
                </strong>
                —sharp jersey art you can stick, clip, or wear every day, packed
                flat with cardboard backing and priced fairly for students.
              </p>
            </div>
          </div>

          <div className={styles.statementCard}>
            <div className={joinClasses(styles.statementHeader, styles.accentPink)}>
              <h2 style={{ fontSize: 20, fontWeight: 700 }}>Our Vision</h2>
            </div>
            <div className={styles.statementBody}>
              <p>
                To give UAAP fans across the Philippines a shop they actually
                trust—ditching confusing Google Forms for clear tracking, easy
                cashless payment, and merch worth collecting every season.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Made-to-Order Policy */}
      <section className="section-bordered section-white" style={{ borderBottom: 0 }}>
        <div className="container-sm">
          <div className={styles.policyBox}>
            <span className="badge badge-cream">Before You Order</span>
            <h2 className={styles.policyTitle}>
              Made-to-Order • Strictly No Rush
            </h2>
            <p className={styles.policyText}>
              We print, cut, and heat-press every item fresh for your
              order—nothing sits pre-packed on a shelf. Keyrings and shirts take
              extra studio time, so if you need your merch for a gift or big
              game day, please place your order early.
            </p>
            <div className="btn-row" style={{ marginTop: 24 }}>
              <Link href="/catalogues" className="btn btn-white">
                <span>Browse Catalogues →</span>
              </Link>
              <Link href="/contact" className="btn btn-blue">
                <span>Read Full FAQs</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
