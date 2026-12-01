import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-16 sm:py-24">
      <div className="rounded-2xl border border-black bg-white p-8 text-center sm:p-12">
        <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3.5 py-1 font-heading text-xs font-bold tracking-wider text-black uppercase">
          404 • Page Not Found
        </span>
        <h1 className="mt-4 font-heading text-3xl font-bold text-black sm:text-4xl">
          Oops — we couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm text-[#3F3F46]">
          Check the link or jump straight back to our UAAP Season 89
          catalogues.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/catalogues"
            className="rounded-full border border-black bg-[#FA98A5] px-6 py-3 font-heading text-sm font-bold text-black hover:bg-[#FA98A5]/80"
          >
            Browse Catalogues →
          </Link>
          <Link
            href="/"
            className="rounded-full border border-black bg-white px-6 py-3 font-heading text-sm font-bold text-black hover:bg-[#FFF9F3]"
          >
            Go Home
          </Link>
        </div>
      </div>
    </section>
  );
}
