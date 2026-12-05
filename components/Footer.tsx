import Image from 'next/image';
import Link from 'next/link';
import { joinClasses } from '@/lib/utils';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={joinClasses('container', styles.inner)}>
        <div className={styles.grid}>
          {/* Brand Column */}
          <div className={styles.brandCol}>
            <Link href="/" className={styles.logoCard}>
              <Image
                src="/images/logo/logo-combination.png"
                alt="PrintedByMicah — Est. 2025, Affordable and Adorable"
                fill
                sizes="176px"
                className={styles.logoImg}
              />
            </Link>
            <p className={styles.tagline}>Affordable and adorable!</p>
            <p className={styles.summary}>
              Made-to-order UAAP Season 89 stickers, fridge magnets, acrylic
              keyrings, and custom tops—printed fresh near Katipunan, Manila.
            </p>
          </div>

          {/* Explore Links */}
          <div>
            <h2 className={styles.colHeading}>Explore</h2>
            <ul className={styles.linkList}>
              <li>
                <Link href="/">Home</Link>
              </li>
              <li>
                <Link href="/catalogues">Catalogues</Link>
              </li>
              <li>
                <Link href="/about">About Us</Link>
              </li>
              <li>
                <Link href="/contact">Contact &amp; FAQs</Link>
              </li>
              <li>
                <Link href="/contact#sizing">Size Guide</Link>
              </li>
            </ul>
          </div>

          {/* Account Links */}
          <div>
            <h2 className={styles.colHeading}>Account</h2>
            <ul className={styles.linkList}>
              <li>
                <Link href="/cart">Cart</Link>
              </li>
              <li>
                <Link href="/orders">My Orders</Link>
              </li>
              <li>
                <Link href="/login">Sign In / Account</Link>
              </li>
              <li>
                <Link href="/admin">Admin Dashboard</Link>
              </li>
            </ul>
          </div>

          {/* Studio Details */}
          <div>
            <h2 className={styles.colHeading}>Studio &amp; Contact</h2>
            <dl className={styles.infoList}>
              <div>
                <dt className={styles.infoLabel}>Operating Hours</dt>
                <dd>Monday – Saturday, 10:00 AM – 6:00 PM</dd>
              </div>
              <div>
                <dt className={styles.infoLabel}>Email</dt>
                <dd>
                  <a
                    href="mailto:micahalexagarcia@gmail.com"
                    className={styles.emailLink}
                  >
                    micahalexagarcia@gmail.com
                  </a>
                </dd>
              </div>
              <div>
                <dt className={styles.infoLabel}>Socials</dt>
                <dd>
                  <a
                    href="https://x.com/printedbymicah"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.emailLink}
                  >
                    X
                  </a>
                  {' / '}
                  <a
                    href="https://www.facebook.com/printedbymicah"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.emailLink}
                  >
                    FB
                  </a>
                  {' / '}
                  <a
                    href="https://www.instagram.com/printedbymicah"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.emailLink}
                  >
                    IG
                  </a>
                  {': @printedbymicah'}
                </dd>
              </div>
              <div>
                <dt className={styles.infoLabel}>Dispatch Area</dt>
                <dd>Near Katipunan, Manila (No pickups)</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Bottom Copyright Row inside white footer */}
        <div className={styles.bottomRow}>
          <p>© PrintedByMicah • Est. 2025</p>
          <p className={styles.legalTags}>
            DELIVERY-ONLY • NO PICKUPS • CASHLESS • MADE-TO-ORDER
          </p>
        </div>
      </div>
    </footer>
  );
}
