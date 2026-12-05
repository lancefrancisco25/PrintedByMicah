import type { ImageLoaderProps } from 'next/image';

const CLOUDINARY_UPLOAD_SEGMENT = '/image/upload/';

export default function cloudinaryLoader({
  src,
  width,
  quality,
}: ImageLoaderProps): string {
  if (!src.startsWith('https://res.cloudinary.com/')) {
    return src;
  }

  const uploadIdx = src.indexOf(CLOUDINARY_UPLOAD_SEGMENT);
  if (uploadIdx === -1) {
    return src;
  }

  const prefix = src.slice(0, uploadIdx + CLOUDINARY_UPLOAD_SEGMENT.length);
  const rest = src.slice(uploadIdx + CLOUDINARY_UPLOAD_SEGMENT.length);
  const q = quality ? `q_${quality}` : 'q_auto';
  const transform = `f_auto,${q},w_${width},c_limit`;

  return `${prefix}${transform}/${rest}`;
}
