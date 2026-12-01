import type { Metadata } from 'next';
import { ContactFormClient } from '@/components/ContactFormClient';
import { FaqAccordionClient } from '@/components/FaqAccordionClient';

export const metadata: Metadata = {
  title: 'Contact, Sizing & FAQs',
  description:
    'Contact PrintedByMicah, check the Cropped Round Neck shirt size chart, and read ordering & shipping FAQs.',
};

const SHIRT_SIZES = [
  { size: 'S', width: '13"', length: '18"' },
  { size: 'M', width: '14"', length: '18.5"' },
  { size: 'L', width: '15"', length: '19"' },
  { size: 'XL', width: '16"', length: '19.5"' },
];

export default function ContactPage() {
  return (
    <div className="w-full">
      {/* Page Header */}
      <section className="border-b border-black bg-[#FFF9F3] py-12 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <span className="inline-block rounded-full border border-black bg-[#FA98A5] px-3.5 py-1 font-heading text-xs font-bold tracking-wider text-black uppercase">
            Contact &amp; Help Center
          </span>
          <h1 className="mt-3 font-heading text-4xl font-bold tracking-tight text-black sm:text-5xl">
            Contact, Sizing &amp; FAQs
          </h1>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-[#3F3F46]">
            Check our shirt measurements, read answers to common ordering
            questions, or drop us a message directly.
          </p>
        </div>
      </section>

      {/* Contact Form + Business Info + Google Map */}
      <section className="border-b border-black bg-white py-14 sm:py-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <ContactFormClient />
          </div>

          <div className="flex flex-col gap-6 lg:col-span-6">
            <div className="rounded-2xl border border-black bg-[#FFF9F3] p-6 sm:p-8">
              <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3 py-0.5 font-heading text-xs font-bold text-black uppercase">
                Studio Info
              </span>
              <h2 className="mt-3 font-heading text-2xl font-bold text-black">
                Reach PrintedByMicah
              </h2>
              <dl className="mt-4 space-y-3 text-sm text-[#3F3F46]">
                <div className="flex flex-col border-b border-black/15 pb-2.5 sm:flex-row sm:justify-between">
                  <dt className="font-semibold text-black">Email</dt>
                  <dd>
                    <a
                      href="mailto:micahalexagarcia@gmail.com"
                      className="underline decoration-black/40 underline-offset-2 hover:text-black"
                    >
                      micahalexagarcia@gmail.com
                    </a>
                  </dd>
                </div>
                <div className="flex flex-col border-b border-black/15 pb-2.5 sm:flex-row sm:justify-between">
                  <dt className="font-semibold text-black">IG / X / FB</dt>
                  <dd>@printedbymicah</dd>
                </div>
                <div className="flex flex-col border-b border-black/15 pb-2.5 sm:flex-row sm:justify-between">
                  <dt className="font-semibold text-black">Operating Hours</dt>
                  <dd>Mon – Sat, 10:00 AM – 6:00 PM</dd>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:gap-4">
                  <dt className="shrink-0 font-semibold text-black">
                    Dispatch Address
                  </dt>
                  <dd className="sm:text-right">
                    38 J. Perez St., Brgy. Masagana, Project 4, Quezon City
                  </dd>
                </div>
              </dl>
            </div>

            <div className="overflow-hidden rounded-2xl border border-black bg-[#FFF9F3]">
              <div className="border-b border-black bg-[#ADD0E4] px-4 py-2.5">
                <p className="font-heading text-xs font-bold tracking-wider text-black uppercase">
                  Dispatch Pin • Project 4, Quezon City (Delivery-Only)
                </p>
              </div>
              <div className="aspect-[16/10] w-full">
                <iframe
                  title="PrintedByMicah Dispatch Location — 38 J. Perez St., Brgy. Masagana, Project 4, Quezon City"
                  src="https://maps.google.com/maps?q=38%20J.%20Perez%20St.%2C%20Brgy.%20Masagana%2C%20Project%204%2C%20Quezon%20City&t=&z=16&ie=UTF8&iwloc=&output=embed"
                  className="h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sizing & Product Specs */}
      <section
        id="sizing"
        className="border-b border-black bg-[#FFF9F3] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <p className="font-heading text-xs font-bold tracking-widest text-[#3F3F46] uppercase">
              Fit &amp; Dimensions
            </p>
            <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight text-black">
              Sizing &amp; Product Specs
            </h2>
          </div>

          <div className="overflow-hidden rounded-2xl border border-black bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black bg-[#FA98A5] px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-black">
                Cropped Round Neck Shirt Size Chart (Inches)
              </h3>
              <span className="rounded-full border border-black bg-white px-3 py-0.5 text-xs font-bold text-black">
                ₱400 each • +₱80 Back Print
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-black bg-[#ADD0E4]/45 font-heading text-xs font-bold tracking-wider text-black uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Size</th>
                    <th className="px-6 py-3.5">Width (Inches)</th>
                    <th className="px-6 py-3.5">Length (Inches)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/15">
                  {SHIRT_SIZES.map((row) => (
                    <tr key={row.size} className="bg-white">
                      <td className="px-6 py-3.5 font-heading font-bold text-black">
                        {row.size}
                      </td>
                      <td className="px-6 py-3.5 text-[#3F3F46]">{row.width}</td>
                      <td className="px-6 py-3.5 text-[#3F3F46]">
                        {row.length}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5 border-t border-black bg-[#FFF9F3] px-6 py-4 text-xs text-[#3F3F46] sm:text-sm">
              <p className="font-medium text-black">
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

      {/* FAQs Accordion */}
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <p className="font-heading text-xs font-bold tracking-widest text-[#3F3F46] uppercase">
              Frequently Asked Questions
            </p>
            <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight text-black">
              Everything You Need to Know
            </h2>
          </div>

          <FaqAccordionClient />
        </div>
      </section>
    </div>
  );
}
