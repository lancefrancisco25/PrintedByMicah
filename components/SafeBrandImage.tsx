'use client';

import { useState } from 'react';
import Image from 'next/image';
import { joinClasses } from '@/lib/utils';
import styles from './SafeBrandImage.module.css';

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
    <div className={joinClasses(styles.frame, 'bg-craft-grid', className)}>
      {validSrc ? (
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized={src.endsWith('.svg')}
          sizes={sizes}
          priority={priority}
          className={joinClasses(
            fit === 'cover' ? styles.imageCover : styles.imageContain,
            imgClassName
          )}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <div className={styles.placeholder}>
          <div className={styles.emblemBox}>
            <Image
              src="/images/logo/logo-pictorial.png"
              alt="PrintedByMicah emblem"
              fill
              sizes="44px"
              className={styles.imageContain}
            />
          </div>
          <span className={styles.labelPill}>
            {label || 'Photo Coming Soon'}
          </span>
          {sublabel ? <span className={styles.sublabel}>{sublabel}</span> : null}
        </div>
      )}
    </div>
  );
}
