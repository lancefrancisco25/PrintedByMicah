'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cn } from 'cn';

interface SafeBrandImageProps {
  src?: string | null;
  alt: string;
  label?: string;
  sublabel?: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
  fit?: 'contain' | 'cover';
}

function isRenderableSrc(src?: string | null): src is string {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

export function SafeBrandImage({
  src,
  alt,
  label,
  sublabel,
  className,
  imgClassName,
  sizes = '(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw',
  priority = false,
  fit = 'contain',
}: SafeBrandImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const validSrc = isRenderableSrc(src) && failedSrc !== src;

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-[#FFF9F3] bg-craft-grid select-none',
        className
      )}
    >
      {validSrc ? (
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized={src.endsWith('.svg')}
          sizes={sizes}
          priority={priority}
          className={cn(
            fit === 'cover' ? 'object-cover' : 'object-contain',
            imgClassName
          )}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center sm:gap-2 sm:p-3.5">
          <div className="relative h-8 w-8 shrink-0 opacity-65 sm:h-11 sm:w-11">
            <Image
              src="/images/logo/logo-pictorial.png"
              alt="PrintedByMicah emblem"
              fill
              sizes="44px"
              className="object-contain"
            />
          </div>
          <span className="inline-block max-w-full truncate rounded-full border border-black bg-[#ADD0E4] px-2 py-0.5 font-heading text-[10px] font-bold tracking-wider text-black uppercase sm:px-2.5 sm:text-[11px]">
            {label || 'Photo Coming Soon'}
          </span>
          {sublabel ? (
            <span className="max-w-[16ch] truncate text-[10px] font-medium text-[#3F3F46] sm:text-[11px]">
              {sublabel}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}
