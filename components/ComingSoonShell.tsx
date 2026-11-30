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
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="rounded-2xl border border-black bg-white p-8 text-center sticker-shadow sm:p-12">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-black bg-[#FFF9F3]">
          <div className="relative h-11 w-11">
            <Image
              src="/images/logo/logo-pictorial.png"
              alt="PrintedByMicah mascot"
              fill
              sizes="44px"
              className="object-contain"
            />
          </div>
        </div>

        <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3.5 py-1 font-heading text-xs font-bold tracking-wider text-black uppercase">
          {badge}
        </span>

        <h1 className="mt-4 font-heading text-3xl font-bold tracking-tight text-black sm:text-4xl">
          {title}
        </h1>

        <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-[#3F3F46]">
          {description}
        </p>

        <div className="mx-auto mt-6 max-w-md rounded-xl border border-black bg-[#FFF9F3] px-4 py-3 text-xs font-semibold text-black">
          {phaseNote}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/catalogues"
            className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3 font-heading text-sm font-bold text-black sticker-shadow sticker-card-hover"
          >
            <span>← Back to Catalogues</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-black bg-white px-6 py-3 font-heading text-sm font-bold text-black transition-colors hover:bg-[#FFF9F3]"
          >
            <span>Go Home</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
