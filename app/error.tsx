'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('PrintedByMicah route error:', error);
  }, [error]);

  return (
    <section className="mx-auto max-w-2xl px-4 py-16 sm:py-24">
      <div className="rounded-2xl border border-black bg-white p-8 text-center sm:p-12">
        <span className="inline-block rounded-full border border-black bg-[#FA98A5] px-3.5 py-1 font-heading text-xs font-bold tracking-wider text-black uppercase">
          Something Went Wrong
        </span>
        <h1 className="mt-4 font-heading text-3xl font-bold text-black">
          We hit a small hiccup
        </h1>
        <p className="mt-2 text-sm text-[#3F3F46]">
          Please try reloading this page. If the issue keeps happening, reach
          out to us at{' '}
          <a
            href="mailto:micahalexagarcia@gmail.com"
            className="font-semibold text-black underline"
          >
            micahalexagarcia@gmail.com
          </a>
          .
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-full border border-black bg-[#FA98A5] px-6 py-3 font-heading text-sm font-bold text-black hover:bg-[#FA98A5]/80"
          >
            Try Again
          </button>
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
