'use client';

import { useState } from 'react';
import Image from 'next/image';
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

export function SafeBrandImage({
  src,
  alt,
  label,
  sublabel,
  className = '',
  imgClassName = '',
  sizes = '(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw',
  priority = false,
  fit = 'contain',
}: SafeBrandImageProps) {
  // Tracks if the image URL failed to load so we can show a fallback box
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const trimmed = src ? src.trim() : '';
  const hasValidUrl =
    Boolean(trimmed) &&
    (trimmed.startsWith('/') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('http://'));
  const showImage = hasValidUrl && failedSrc !== trimmed;

  return (
    <div className={`${styles.frame} bg-craft-grid ${className}`.trim()}>
      {showImage ? (
        <Image
          src={trimmed}
          alt={alt}
          fill
          unoptimized={trimmed.endsWith('.svg')}
          sizes={sizes}
          priority={priority}
          className={`${fit === 'cover' ? styles.imageCover : styles.imageContain} ${imgClassName}`.trim()}
          onError={() => setFailedSrc(trimmed)}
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
