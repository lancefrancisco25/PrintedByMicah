import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'How PrintedByMicah went from a 4-hour NIKI concert sticker swap project to making UAAP Season 89 fan merch in Quezon City.',
};

const TIMELINE_MILESTONES = [
  {
    step: 'Chapter 01',
    title: '4 Hours of NIKI Concert Swaps',
    body: 'It started with concert freebies. While listening to NIKI, Micah spent four hours illustrating her very first sticker sheet. Friends and fellow fans asked to buy a set that same day—and PrintedByMicah was born.',
    accent: 'bg-[#ADD0E4]',
  },
  {
    step: 'Chapter 02',
    title: 'Dog Stickers & The 16K-Engagement UAAP Post',
    body: 'After making dog stickers inspired by her own pup, a UAAP fan suggested jersey designs since none existed yet. Her first UAAP post blew up on X with over 16,000 engagements.',
    accent: 'bg-[#FA98A5]',
  },
  {
    step: 'Chapter 03',
    title: 'Better Packaging, More Merch Styles',
    body: 'What began wrapped in scratch paper now ships in cardboard-backed pouches across the Philippines—from die-cut stickers and fridge magnets to 2.5" acrylic keyrings and game-day tops.',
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
              How PrintedByMicah Started
            </h1>
            <p className="text-base leading-relaxed text-[#3F3F46] sm:text-lg">
              What started as four hours making concert swap stickers is now a
              student-run studio printing affordable, adorable UAAP Season 89
              fan merch shipped nationwide.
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
                  To keep fan merch genuinely{' '}
                  <strong className="text-black">affordable and adorable</strong>
                  —sharp jersey art you can stick, clip, or wear every day,
                  packed flat with cardboard backing and priced fairly for
                  students.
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
                  To give UAAP fans across the Philippines a shop they actually
                  trust—ditching confusing Google Forms for clear tracking, easy
                  cashless payment, and merch worth collecting every season.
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
              Before You Order
            </span>
            <h2 className="mt-4 font-heading text-2xl font-bold text-black sm:text-3xl">
              Made-to-Order • Strictly No Rush
            </h2>
            <p className="mt-3 text-base leading-relaxed text-black">
              We print, cut, and heat-press every item fresh for your order—nothing
              sits pre-packed on a shelf. Keyrings and shirts take extra studio
              time, so if you need your merch for a gift or big game day, please
              place your order early.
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
