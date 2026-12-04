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
    <section className="container-xs page-section">
      <div className="card card-center">
        <span className="badge badge-pink">Something Went Wrong</span>
        <h1 className="page-title" style={{ marginTop: 16 }}>
          We hit a small hiccup
        </h1>
        <p className="muted-text" style={{ marginTop: 10 }}>
          Please try reloading this page. If the issue keeps happening, reach
          out to us at{' '}
          <a
            href="mailto:micahalexagarcia@gmail.com"
            className="text-link"
          >
            micahalexagarcia@gmail.com
          </a>
          .
        </p>
        <div className="btn-row-center" style={{ marginTop: 28 }}>
          <button
            type="button"
            onClick={() => reset()}
            className="btn btn-pink"
          >
            Try Again
          </button>
          <Link href="/" className="btn btn-white">
            Go Home
          </Link>
        </div>
      </div>
    </section>
  );
}
