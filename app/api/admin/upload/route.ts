import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth';

const ALLOWED_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
]);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Cloudinary is not configured on the server. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to .env.local (or paste a Cloudinary URL directly).',
      },
      { status: 501 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const rawFolder = String(formData.get('folder') || 'printedbymicah/uploads')
      .replace(/[^a-zA-Z0-9/_-]/g, '')
      .slice(0, 80);
    const folder = rawFolder || 'printedbymicah/uploads';

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: 'Select an image file to upload.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Only PNG, JPG, WebP, or SVG images are supported.',
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Image must be 10 MB or smaller.' },
        { status: 400 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto
      .createHash('sha1')
      .update(paramsToSign)
      .digest('hex');

    const uploadBody = new FormData();
    uploadBody.append('file', file);
    uploadBody.append('api_key', apiKey);
    uploadBody.append('timestamp', String(timestamp));
    uploadBody.append('folder', folder);
    uploadBody.append('signature', signature);

    const cloudinaryRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      {
        method: 'POST',
        body: uploadBody,
      }
    );

    const json = (await cloudinaryRes.json()) as {
      secure_url?: string;
      public_id?: string;
      error?: { message?: string };
    };

    if (!cloudinaryRes.ok || !json.secure_url) {
      return NextResponse.json(
        {
          ok: false,
          error: json.error?.message || 'Cloudinary upload failed.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      url: json.secure_url,
      public_id: json.public_id ?? null,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Could not upload image to Cloudinary.' },
      { status: 400 }
    );
  }
}
