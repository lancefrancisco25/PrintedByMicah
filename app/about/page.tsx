import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Learn how PrintedByMicah started from 4 hours of NIKI concert swap stickers to viral UAAP jersey merch.',
};

const TIMELINE_MILESTONES = [
  {
    step: 'Chapter 01',
    title: '4 Hours of NIKI Concert Swap Stickers',
    body: 'It all started in concert fan culture—where fans swap small custom merch for freebies. Inspired while listening to NIKI, Micah spent four hours designing her very first set of stickers. Friends and fellow fans immediately asked to buy them, and PrintedByMicah was born that very day.',
    accent: 'bg-[#ADD0E4]',
  },
  {
    step: 'Chapter 02',
    title: 'Dog Stickers & The 16K-Engagement UAAP Idea',
    body: 'After NIKI stickers and cute dog stickers inspired by her own pup, a fellow UAAP fan suggested jersey designs since there were no UAAP jersey stickers on the market. The very first UAAP posts blew up on X (Twitter) with over 16,000 engagements.',
    accent: 'bg-[#FA98A5]',
  },
  {
    step: 'Chapter 03',
    title: 'Upgraded Packaging & Custom Pouches',
    body: 'From sticker sets once wrapped in scratch paper, PrintedByMicah has grown into cardboard-backed plastic packaging, custom delivery pouches, fridge magnets, 2.5" acrylic keyrings, and custom tops shipped all across the Philippines.',
    accent: 'bg-[#FFF9F3]',
  },
];

export default function AboutPage() {
  return (
    <div className="w-full">
      {/* Header Band */}
      <section className="border-b border-black bg-[#FFF9F3] py-12 sm:py-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-4 lg:col-span-7">
            <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3.5 py-1 font-heading text-xs font-bold tracking-wider text-black uppercase">
              Est. 2025 • Quezon City
            </span>
            <h1 className="font-heading text-4xl font-bold tracking-tight text-black sm:text-5xl">
              The Story Behind PrintedByMicah
            </h1>
            <p className="text-base leading-relaxed text-[#3F3F46] sm:text-lg">
              Started as a spur-of-the-moment concert swap project, now crafting
              affordable and adorable UAAP Season 89 stickers, magnets,
              keyrings, and tops for fans nationwide.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="flex items-center justify-center rounded-2xl border border-black bg-[#ADD0E4] p-8">
              <div className="relative h-44 w-56">
                <Image
                  src="/images/logo/logo-combination.png"
                  alt="PrintedByMicah Est. 2025 — Affordable and Adorable"
                  fill
                  sizes="224px"
                  className="object-contain"
                  priority
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Origin Story Timeline */}
      <section className="border-b border-black bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="font-heading text-xs font-bold tracking-widest text-[#3F3F46] uppercase">
              How It All Started
            </p>
            <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight text-black">
              From Concert Swaps to Game-Day Merch
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {TIMELINE_MILESTONES.map((item) => (
              <article
                key={item.step}
                className="flex flex-col overflow-hidden rounded-2xl border border-black bg-[#FFF9F3]"
              >
                <div className={`border-b border-black px-5 py-3 ${item.accent}`}>
                  <span className="font-heading text-xs font-bold tracking-wider text-black uppercase">
                    {item.step}
                  </span>
                </div>
                <div className="flex-1 p-6">
                  <h3 className="font-heading text-xl font-bold text-black">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#3F3F46]">
                    {item.body}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Mission & Vision Framed Cards */}
      <section className="border-b border-black bg-[#FFF9F3] py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border border-black bg-white">
              <div className="border-b border-black bg-[#ADD0E4] px-6 py-4">
                <h2 className="font-heading text-xl font-bold text-black">
                  Our Mission
                </h2>
              </div>
              <div className="p-6">
                <p className="text-base leading-relaxed text-[#3F3F46]">
                  To keep fan merchandise genuinely{' '}
                  <strong className="text-black">affordable and adorable</strong>
                  —delivering crisp, collectible jersey artworks across
                  stickers, magnets, keyrings, and tops with honest pricing and
                  careful, cardboard-backed packaging.
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-black bg-white">
              <div className="border-b border-black bg-[#FA98A5] px-6 py-4">
                <h2 className="font-heading text-xl font-bold text-black">
                  Our Vision
                </h2>
              </div>
              <div className="p-6">
                <p className="text-base leading-relaxed text-[#3F3F46]">
                  To be the go-to student-run custom merch studio for UAAP fans
                  and communities across the Philippines, replacing messy order
                  forms with transparent tracking and stress-free cashless
                  ordering.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Prominent Made-to-Order • Strictly No Rush Card */}
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-black bg-[#FA98A5] p-6 sm:p-10">
            <span className="inline-block rounded-full border border-black bg-[#FFF9F3] px-3.5 py-1 font-heading text-xs font-bold tracking-wider text-black uppercase">
              Important Production Policy
            </span>
            <h2 className="mt-4 font-heading text-2xl font-bold text-black sm:text-3xl">
              Made-to-Order • Strictly No Rush
            </h2>
            <p className="mt-3 text-base leading-relaxed text-black">
              Every PrintedByMicah item is printed and prepared specifically for
              your order—we do not keep pre-packed rush inventory on standby,
              and acrylic keyrings and apparel require dedicated production time.
              If you are ordering as a gift or for a specific game day, please
              order well in advance.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/catalogues"
                className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FFF9F3] px-6 py-3 font-heading text-sm font-bold text-black"
              >
                <span>Browse Catalogues →</span>
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-black bg-white px-6 py-3 font-heading text-sm font-bold text-black hover:bg-[#ADD0E4]"
              >
                <span>Read Full FAQs</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
