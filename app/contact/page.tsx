import type { Metadata } from 'next';
import { ContactFormClient } from '@/components/ContactFormClient';
import { FaqAccordionClient } from '@/components/FaqAccordionClient';
import { joinClasses } from '@/lib/utils';
import styles from './contact.module.css';

export const metadata: Metadata = {
  title: 'Contact, Sizing & FAQs',
  description:
    'Contact PrintedByMicah, check the Cropped Round Neck shirt size chart, and read ordering & shipping FAQs.',
  openGraph: {
    title: 'Contact, Sizing & FAQs | PrintedByMicah',
    description:
      'Contact PrintedByMicah, check the Cropped Round Neck shirt size chart, and read ordering & shipping FAQs.',
  },
};

const SHIRT_SIZES = [
  { size: 'S', width: '13"', length: '18"' },
  { size: 'M', width: '14"', length: '18.5"' },
  { size: 'L', width: '15"', length: '19"' },
  { size: 'XL', width: '16"', length: '19.5"' },
];

export default function ContactPage() {
  return (
    <div>
      {/* Header */}
      <section className="section-bordered section-cream">
        <div className="container-md">
          <span className="badge badge-pink">Help &amp; Size Guide</span>
          <h1 className="page-title" style={{ marginTop: 12 }}>
            Contact, Sizing &amp; FAQs
          </h1>
          <p className="lead-text">
            Find your shirt fit, get quick answers on shipping and bundles, or
            message Micah directly.
          </p>
        </div>
      </section>

      {/* Contact Form & Studio Info */}
      <section className="section-bordered section-white">
        <div className={joinClasses('container-md', styles.twoColGrid)}>
          <div>
            <ContactFormClient />
          </div>

          <div className={styles.rightCol}>
            <div className="card-cream card-padded">
              <span className="badge badge-blue">Studio Info</span>
              <h2 style={{ marginTop: 12, fontSize: 24, fontWeight: 700 }}>
                Reach PrintedByMicah
              </h2>
              <dl className={styles.infoList}>
                <div className={styles.infoRow}>
                  <dt className={styles.infoLabel}>Email</dt>
                  <dd>
                    <a
                      href="mailto:micahalexagarcia@gmail.com"
                      className="text-link"
                    >
                      micahalexagarcia@gmail.com
                    </a>
                  </dd>
                </div>
                <div className={styles.infoRow}>
                  <dt className={styles.infoLabel}>IG / X / FB</dt>
                  <dd>@printedbymicah</dd>
                </div>
                <div className={styles.infoRow}>
                  <dt className={styles.infoLabel}>Operating Hours</dt>
                  <dd>Mon – Sat, 10:00 AM – 6:00 PM</dd>
                </div>
                <div className={styles.infoRowLast}>
                  <dt className={styles.infoLabel}>Dispatch Area</dt>
                  <dd className={styles.infoValueRight}>
                    Near Katipunan, Manila (Delivery-only — no pickups)
                  </dd>
                </div>
              </dl>
            </div>

            <div className={styles.policyCard}>
              <div className={styles.policyCardHeader}>
                <p className="eyebrow" style={{ color: 'var(--black)' }}>
                  Delivery-Only • Near Katipunan, Manila
                </p>
              </div>
              <div className={styles.policyCardBody}>
                <p
                  style={{
                    fontFamily: 'var(--font-title)',
                    fontSize: 16,
                    fontWeight: 700,
                    color: 'var(--black)',
                  }}
                >
                  Pickups &amp; Walk-Ins Are Not Permitted
                </p>
                <p>
                  For privacy, we do not share an exact street address or accept
                  in-person pickups. All orders ship straight to your doorstep
                  from near Katipunan, Manila via <strong>J&amp;T Express</strong>{' '}
                  (nationwide) or <strong>GrabExpress / Lalamove</strong>{' '}
                  (Metro Manila).
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sizing Chart */}
      <section id="sizing" className="section-bordered section-cream">
        <div className="container-sm">
          <div style={{ marginBottom: 24 }}>
            <p className="eyebrow">Find Your Fit</p>
            <h2 className="section-title">Shirt Sizes &amp; Keyring Specs</h2>
          </div>

          <div className="table-card">
            <div className={styles.sizeCardHeader}>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>
                Cropped Round Neck Shirt Size Chart (Inches)
              </h3>
              <span className="badge badge-white">
                ₱400 each • +₱80 Back Print
              </span>
            </div>

            <div className="table-scroll">
              <table className="data-table">
                <thead style={{ backgroundColor: 'rgba(173, 208, 228, 0.45)' }}>
                  <tr>
                    <th>Size</th>
                    <th>Width (Inches)</th>
                    <th>Length (Inches)</th>
                  </tr>
                </thead>
                <tbody>
                  {SHIRT_SIZES.map((row) => (
                    <tr key={row.size}>
                      <td style={{ fontFamily: 'var(--font-title)', fontWeight: 700 }}>
                        {row.size}
                      </td>
                      <td style={{ color: 'var(--gray-text)' }}>{row.width}</td>
                      <td style={{ color: 'var(--gray-text)' }}>{row.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={styles.sizeCardFooter}>
              <p style={{ fontWeight: 600, color: 'var(--black)' }}>
                Allow +/- 0.5 inch difference due to manual measurement.
              </p>
              <p>
                Halter Top &amp; Tube Top: <strong>Free Size</strong> • Acrylic
                Keyrings: <strong>approx. 2.5&quot; × 2.5&quot;</strong>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="section-bordered section-white" style={{ borderBottom: 0 }}>
        <div className="container-sm">
          <div style={{ marginBottom: 24 }}>
            <p className="eyebrow">Frequently Asked Questions</p>
            <h2 className="section-title">Everything You Need to Know</h2>
          </div>

          <FaqAccordionClient />
        </div>
      </section>
    </div>
  );
}
