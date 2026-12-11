import { NextRequest } from 'next/server';
import { createServerSupabaseClient, createPublicSupabaseClient } from '@/lib/supabase/server';
import { getCachedData, setCachedData, invalidateCache } from '@/lib/redis';
import { apiSuccessSecure, apiFailure, PUBLIC_CACHE_HEADERS, isValidUUID } from '@/lib/api/response';
import { checkContentViolation } from '@/lib/moderation';
import { revalidateTag } from 'next/cache';
import { matchEdgeCache, putEdgeCache } from '@/lib/edge-cache';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'private, no-cache, no-store, max-age=0, must-revalidate',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
};

const REVIEW_COLS =
  'id, product_id, user_id, rating, body, easy_to_use, customizable, reliable, value_for_money, pros, cons, alternatives_vs, views, created_at';

// GET /t/reviews?productId=xxx OR ?userId=xxx
export async function GET(request: NextRequest) {
  try {
    const edgeHit = await matchEdgeCache(request);
    if (edgeHit) return edgeHit;

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId') || searchParams.get('product_id');
    const userId = searchParams.get('userId') || searchParams.get('user_id');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const rawLimit = parseInt(searchParams.get('limit') || '50', 10);
    const limit = Math.min(Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 50, 100);
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    if (userId) {
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('reviews')
        .select(`${REVIEW_COLS}, product:products(id,name,tagline,logo_url)`)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(from, to);
      if (error) return apiFailure(error.message, 500);
      return apiSuccessSecure(data || [], 200, NO_CACHE_HEADERS);
    }

    if (!productId) return apiFailure('productId or userId is required', 400);
    if (!isValidUUID(productId)) {
      return putEdgeCache(request, apiSuccessSecure([], 200, PUBLIC_CACHE_HEADERS), 300);
    }

    const cacheKey = page === 1 && limit === 50 ? `reviews:product:${productId}` : `reviews:product:${productId}:p${page}:l${limit}`;
    const cached = await getCachedData<any[]>(cacheKey);
    if (cached) return putEdgeCache(request, apiSuccessSecure(cached, 200, PUBLIC_CACHE_HEADERS), 300);

    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('reviews')
      .select(`${REVIEW_COLS}, user:profiles(id, username, full_name, avatar_url, headline, karma_points, is_maker)`)
      .eq('product_id', productId)
      .order('created_at', { ascending: false })
      .range(from, to);
    if (error) return apiFailure(error.message, 500);

    const list = data || [];
    await setCachedData(cacheKey, list, 300);
    return putEdgeCache(request, apiSuccessSecure(list, 200, PUBLIC_CACHE_HEADERS), 300);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to fetch reviews', 500);
  }
}

// POST /t/reviews
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) return apiFailure('Unauthorized: please sign in to post a review', 401);

    const body = await request.json();
    const { productId, product_id, rating, body: reviewBody, easy_to_use, customizable, reliable, value_for_money, pros, cons, alternatives_vs } = body;
    const pId = productId || product_id;
    const uId = user.id;

    if (!pId || !rating) return apiFailure('productId and rating are required', 400);

    if (reviewBody) {
      const violation = checkContentViolation(reviewBody);
      if (violation.hasViolation) {
        return apiFailure(violation.message || 'Content violation detected', 400);
      }
    }

    let dbClient: any = supabase;
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      try {
        const { createAdminSupabaseClient } = await import('@/lib/supabase/admin');
        dbClient = createAdminSupabaseClient();
      } catch {
        dbClient = supabase;
      }
    }

    const { data: review, error } = await dbClient
      .from('reviews')
      .insert({
        product_id: pId,
        user_id: uId,
        rating,
        body: reviewBody || null,
        easy_to_use: easy_to_use ?? null,
        customizable: customizable ?? null,
        reliable: reliable ?? null,
        value_for_money: value_for_money ?? null,
        pros: pros || [],
        cons: cons || [],
        alternatives_vs: alternatives_vs || null,
      })
      .select(`${REVIEW_COLS}, user:profiles(id, username, full_name, avatar_url, headline, karma_points, is_maker)`)
      .single();

    if (error) return apiFailure(error.message, 500);

    await invalidateCache(`reviews:product:${pId}`);
    try {
      (revalidateTag as any)(`reviews-${pId}`, 'max');
    } catch {}
    return apiSuccessSecure(review, 201);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to post review', 500);
  }
}

// PATCH /t/reviews — increment view count
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;
    if (!id) return apiFailure('id is required', 400);

    const supabase = await createServerSupabaseClient();
    const { data: rpcViews, error: rpcErr } = await supabase.rpc('increment_review_views', { review_id: id });
    if (!rpcErr && typeof rpcViews === 'number') {
      return apiSuccessSecure({ views: rpcViews });
    }

    const { data: current } = await supabase.from('reviews').select('views').eq('id', id).maybeSingle();
    if (!current) return apiFailure('Review not found', 404);
    const nextViews = (current.views || 0) + 1;
    await supabase.from('reviews').update({ views: nextViews }).eq('id', id);

    return apiSuccessSecure({ views: nextViews });
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to update review views', 500);
  }
}

// DELETE /t/reviews?id=xxx
export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) return apiFailure('Unauthorized', 401);

    const id = new URL(request.url).searchParams.get('id');
    if (!id) return apiFailure('id is required', 400);

    const { data: existing } = await supabase.from('reviews').select('user_id, product_id').eq('id', id).maybeSingle();
    if (!existing) return apiFailure('Review not found', 404);
    if (existing.user_id !== user.id) return apiFailure('Forbidden', 403);

    const { data: deleted, error } = await supabase
      .from('reviews').delete().eq('id', id).eq('user_id', user.id).select('product_id').maybeSingle();
    if (error) return apiFailure(error.message, 500);

    if (deleted?.product_id) await invalidateCache(`reviews:product:${deleted.product_id}`);
    return apiSuccessSecure({ success: true });
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to delete review', 500);
  }
}


