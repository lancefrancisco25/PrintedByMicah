import Link from 'next/link';
import Image from 'next/image';

interface ComingSoonShellProps {
  badge: string;
  title: string;
  description: string;
  phaseNote: string;
}

export function ComingSoonShell({
  badge,
  title,
  description,
  phaseNote,
}: ComingSoonShellProps) {
  return (
    <section className="container-sm page-section">
      <div className="card card-center">
        <div
          style={{
            width: 64,
            height: 64,
            margin: '0 auto 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 16,
            border: '1px solid #000',
            backgroundColor: '#FFF9F3',
          }}
        >
          <Image
            src="/images/logo/logo-pictorial.png"
            alt="PrintedByMicah mascot"
            width={44}
            height={44}
            style={{ objectFit: 'contain' }}
          />
        </div>

        <span className="badge badge-blue">{badge}</span>

        <h1 className="page-title" style={{ marginTop: 16 }}>
          {title}
        </h1>

        <p className="lead-text" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
          {description}
        </p>

        <div
          className="card-cream"
          style={{
            maxWidth: 448,
            margin: '24px auto 0',
            padding: '12px 16px',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {phaseNote}
        </div>

        <div className="btn-row-center" style={{ marginTop: 28 }}>
          <Link href="/catalogues" className="btn btn-pink">
            <span>← Back to Catalogues</span>
          </Link>
          <Link href="/" className="btn btn-white">
            <span>Go Home</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
