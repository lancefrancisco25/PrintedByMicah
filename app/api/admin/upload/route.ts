import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth';
import { uploadImageToCloudinary } from '@/lib/cloudinary-upload';

export async function POST(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  try {
    const formData = await request.formData();
    const result = await uploadImageToCloudinary(
      formData.get('file'),
      String(formData.get('folder') || 'printedbymicah/uploads'),
      { allowSvg: true }
    );

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({
      ok: true,
      url: result.url,
      public_id: result.public_id,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Could not upload image to Cloudinary.' },
      { status: 400 }
    );
  }
}
