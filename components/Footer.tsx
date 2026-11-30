import Image from 'next/image';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-black bg-white text-black">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-4 lg:col-span-4">
            <Link href="/" className="inline-block">
              <div className="relative h-28 w-44 overflow-hidden rounded-xl border border-black bg-[#ADD0E4] p-2">
                <Image
                  src="/images/logo/logo-combination.png"
                  alt="PrintedByMicah — Est. 2025, Affordable and Adorable"
                  fill
                  sizes="176px"
                  className="object-contain p-1.5"
                />
              </div>
            </Link>
            <p className="font-heading text-base font-bold text-black">
              Affordable and adorable!
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-[#3F3F46]">
              Made-to-order UAAP Season 89 stickers, magnets, acrylic keyrings,
              and custom tops crafted in Quezon City.
            </p>
          </div>

          {/* Explore Links */}
          <div className="space-y-3 lg:col-span-2">
            <h2 className="font-heading text-xs font-bold tracking-widest text-black uppercase">
              Explore
            </h2>
            <ul className="space-y-2 text-sm text-[#3F3F46]">
              <li>
                <Link href="/" className="hover:text-black hover:underline">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/catalogues"
                  className="hover:text-black hover:underline"
                >
                  Catalogues
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-black hover:underline">
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:text-black hover:underline"
                >
                  Contact &amp; FAQs
                </Link>
              </li>
              <li>
                <Link
                  href="/contact#sizing"
                  className="hover:text-black hover:underline"
                >
                  Sizing &amp; Specs
                </Link>
              </li>
            </ul>
          </div>

          {/* Account & Shop Links */}
          <div className="space-y-3 lg:col-span-3">
            <h2 className="font-heading text-xs font-bold tracking-widest text-black uppercase">
              Shop &amp; Portal
            </h2>
            <ul className="space-y-2 text-sm text-[#3F3F46]">
              <li>
                <Link href="/cart" className="hover:text-black hover:underline">
                  Cart (Coming Soon)
                </Link>
              </li>
              <li>
                <Link
                  href="/orders"
                  className="hover:text-black hover:underline"
                >
                  My Orders (Coming Soon)
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-black hover:underline">
                  Customer Sign In (Coming Soon)
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-black hover:underline">
                  Admin Dashboard (Coming Soon)
                </Link>
              </li>
            </ul>
          </div>

          {/* Studio Details */}
          <div className="min-w-0 space-y-3 lg:col-span-3">
            <h2 className="font-heading text-xs font-bold tracking-widest text-black uppercase">
              Studio &amp; Contact
            </h2>
            <dl className="space-y-2 text-sm text-[#3F3F46]">
              <div>
                <dt className="font-semibold text-black">Operating Hours</dt>
                <dd>Monday – Saturday, 10:00 AM – 6:00 PM</dd>
              </div>
              <div>
                <dt className="font-semibold text-black">Email</dt>
                <dd className="break-words">
                  <a
                    href="mailto:micahalexagarcia@gmail.com"
                    className="break-all underline decoration-black/40 underline-offset-2 hover:text-black sm:break-normal"
                  >
                    micahalexagarcia@gmail.com
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-black">Socials</dt>
                <dd>X / FB / IG: @printedbymicah</dd>
              </div>
              <div>
                <dt className="font-semibold text-black">Dispatch Area</dt>
                <dd>Project 4, Quezon City</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Bottom Legal Strip */}
      <div className="border-t border-black bg-[#ADD0E4] px-4 py-3 text-black sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-xs font-semibold sm:flex-row">
          <p>© PrintedByMicah • Est. 2025</p>
          <p className="tracking-wider uppercase">
            DELIVERY-ONLY • CASHLESS • MADE-TO-ORDER
          </p>
        </div>
      </div>
    </footer>
  );
}
