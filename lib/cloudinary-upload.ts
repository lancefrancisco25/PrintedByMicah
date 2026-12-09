import crypto from 'node:crypto';

const DEFAULT_ALLOWED_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
]);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export type CloudinaryUploadResult =
  | { ok: true; url: string; public_id: string | null }
  | { ok: false; status: number; error: string };

/**
 * Validate and upload an image File to a signed Cloudinary folder.
 */
export async function uploadImageToCloudinary(
  file: unknown,
  rawFolder: string,
  options?: { allowSvg?: boolean }
): Promise<CloudinaryUploadResult> {
  let cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  let apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  let apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if ((!cloudName || !apiKey || !apiSecret) && process.env.CLOUDINARY_URL) {
    try {
      const parsed = new URL(process.env.CLOUDINARY_URL.trim());
      cloudName = cloudName || parsed.hostname;
      apiKey = apiKey || decodeURIComponent(parsed.username);
      apiSecret = apiSecret || decodeURIComponent(parsed.password);
    } catch {
      // Ignore malformed CLOUDINARY_URL
    }
  }

  if (!cloudName || !apiKey || !apiSecret) {
    return {
      ok: false,
      status: 501,
      error:
        'Cloudinary is not configured on the server. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to .env.local.',
    };
  }

  if (cloudName.toLowerCase() === 'root') {
    return {
      ok: false,
      status: 500,
      error:
        'CLOUDINARY_CLOUD_NAME is set to "Root" (the API key name) instead of your Cloudinary Cloud Name. Update CLOUDINARY_CLOUD_NAME in Vercel / .env.local.',
    };
  }

  if (!(file instanceof File)) {
    return { ok: false, status: 400, error: 'Select an image file to upload.' };
  }

  const allowSvg = options?.allowSvg ?? true;
  if (!DEFAULT_ALLOWED_TYPES.has(file.type) || (!allowSvg && file.type === 'image/svg+xml')) {
    return {
      ok: false,
      status: 400,
      error: allowSvg
        ? 'Only PNG, JPG, WebP, or SVG images are supported.'
        : 'Only PNG, JPG, or WebP receipt images are supported.',
    };
  }

  if (file.size > MAX_BYTES) {
    return { ok: false, status: 400, error: 'Image must be 10 MB or smaller.' };
  }

  const sanitizedFolder =
    rawFolder.replace(/[^a-zA-Z0-9/_-]/g, '').slice(0, 80) ||
    'printedbymicah/uploads';

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = `folder=${sanitizedFolder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto
    .createHash('sha1')
    .update(paramsToSign)
    .digest('hex');

  const uploadBody = new FormData();
  uploadBody.append('file', file);
  uploadBody.append('api_key', apiKey);
  uploadBody.append('timestamp', String(timestamp));
  uploadBody.append('folder', sanitizedFolder);
  uploadBody.append('signature', signature);

  const cloudinaryRes = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: 'POST', body: uploadBody }
  );

  const json = (await cloudinaryRes.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!cloudinaryRes.ok || !json.secure_url) {
    return {
      ok: false,
      status: 502,
      error: json.error?.message || 'Cloudinary upload failed.',
    };
  }

  return {
    ok: true,
    url: json.secure_url,
    public_id: json.public_id ?? null,
  };
}
