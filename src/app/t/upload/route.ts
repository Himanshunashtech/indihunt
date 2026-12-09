import { NextRequest } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { apiSuccessSecure, apiFailure } from '@/lib/api/response';

export const dynamic = 'force-dynamic';

const ALLOWED_BUCKETS = new Set([
  'product-screenshots',
  'products',
  'avatars',
  'logos',
  'billboards',
  'stories',
]);

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const rawBucket = (formData.get('bucket') as string) || 'product-screenshots';
    const bucket = ALLOWED_BUCKETS.has(rawBucket) ? rawBucket : null;

    if (!bucket) {
      return apiFailure('Invalid storage bucket', 400);
    }

    if (!file || typeof file === 'string') {
      return apiFailure('No file uploaded', 400);
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return apiFailure('File size must be between 1 byte and 5MB', 400);
    }

    const mimeType = (file.type || '').toLowerCase().split(';')[0].trim();
    const safeExt = ALLOWED_MIME_TO_EXT[mimeType];
    if (!safeExt) {
      return apiFailure('Unsupported file type. Allowed: PNG, JPEG, WebP, GIF, AVIF', 400);
    }

    const rawExt = (file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (rawExt === 'html' || rawExt === 'htm' || rawExt === 'svg' || rawExt === 'js') {
      return apiFailure('Executable or SVG/HTML file extensions are not allowed', 400);
    }

    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${safeExt}`;
    const filePath = `uploads/${user.id}/${fileName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const adminSupabase = createAdminSupabaseClient();
    const { error: uploadError } = await adminSupabase.storage
      .from(bucket)
      .upload(filePath, buffer, {
        contentType: mimeType,
        upsert: true,
      });

    if (uploadError) {
      return apiFailure(uploadError.message, 500);
    }

    const { data: publicUrlData } = adminSupabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return apiSuccessSecure({ url: publicUrlData.publicUrl });
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to upload media', 500);
  }
}
