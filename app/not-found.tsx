import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="container-xs page-section">
      <div className="card card-center">
        <span className="badge badge-blue">404 • Page Not Found</span>
        <h1 className="page-title" style={{ marginTop: 16 }}>
          We couldn&apos;t find that page
        </h1>
        <p className="muted-text" style={{ marginTop: 10 }}>
          Double-check the link or head back to shop our UAAP Season 89 sheets.
        </p>
        <div className="btn-row-center" style={{ marginTop: 28 }}>
          <Link href="/catalogues" className="btn btn-pink">
            Shop All Designs →
          </Link>
          <Link href="/" className="btn btn-white">
            Go Home
          </Link>
        </div>
      </div>
    </section>
  );
}
