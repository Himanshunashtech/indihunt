import { NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { apiSuccessSecure, apiFailure } from '@/lib/api/response';
import { invalidateCache, invalidateCachePattern } from '@/lib/redis';
import { bumpFeedVersion } from '@/lib/cache';
import { getProductSlug } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.role !== 'admin') {
      return apiFailure('Forbidden - Admin access required', 403);
    }

    const { id: productId } = await params;
    const body = await request.json().catch(() => ({}));
    const { action } = body;

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId);
    if (!productId || !isUuid || !action) {
      return apiFailure('Valid productId and action are required', 400);
    }

    const updates = action === 'feature'
      ? { editor_pick: true, featured: true, featured_at: new Date().toISOString(), never_feature: false }
      : { editor_pick: false, featured: false, never_feature: true };

    const { data: updated, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', productId)
      .select('id, name')
      .maybeSingle();

    if (error) {
      return apiFailure(error.message, 500);
    }

    await Promise.allSettled([
      invalidateCachePattern('redis_products_'),
      invalidateCache('public_products'),
      invalidateCache(`product_detail_${productId.toLowerCase()}`),
      updated?.name ? invalidateCache(`product_detail_${getProductSlug(updated.name).toLowerCase()}`) : Promise.resolve(),
      bumpFeedVersion(),
    ]);

    return apiSuccessSecure({ success: true, featured: action === 'feature' });
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to feature product', 500);
  }
}
