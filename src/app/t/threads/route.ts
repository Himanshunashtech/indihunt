import { NextRequest } from 'next/server';
import { createServerSupabaseClient, createPublicSupabaseClient } from '@/lib/supabase/server';
import { getCachedData, setCachedData, invalidateCachePattern } from '@/lib/redis';
import { apiSuccessSecure, apiFailure, PUBLIC_CACHE_HEADERS } from '@/lib/api/response';
import { matchEdgeCache, putEdgeCache } from '@/lib/edge-cache';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const edgeHit = await matchEdgeCache(request);
    if (edgeHit) return edgeHit;

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const authorId = searchParams.get('authorId') || searchParams.get('author_id');
    const category = searchParams.get('category');
    const productId = searchParams.get('productId') || searchParams.get('product_id');
    const queryStr = searchParams.get('q') || searchParams.get('search');
    const rawLimit = parseInt(searchParams.get('limit') || (queryStr ? '100' : '50'), 10);
    const limit = Math.min(Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 50, 100);

    const cacheKey = productId
      ? `threads_product_${productId}_${limit}`
      : `threads_${category || 'all'}_${limit}`;

    if (!userId && !authorId && !queryStr) {
      const cached = await getCachedData<any[]>(cacheKey);
      if (cached && Array.isArray(cached) && cached.length > 0) {
        return putEdgeCache(request, apiSuccessSecure(cached, 200, PUBLIC_CACHE_HEADERS), 120);
      }
    }

    const supabase = (userId || authorId) ? await createServerSupabaseClient() : createPublicSupabaseClient();
    let query = supabase
      .from('threads')
      .select('id, title, body, category, product_id, upvotes_count, comments_count, created_at, user:profiles(id, username, full_name, avatar_url, headline, karma_points)')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (productId) {
      query = query.eq('product_id', productId);
    }

    if (authorId) {
      query = query.eq('user_id', authorId);
    }

    if (category) {
      query = query.eq('category', category);
    }

    if (queryStr) {
      const safeQ = queryStr.replace(/[%,()*\\]/g, ' ').trim();
      if (safeQ) {
        query = query.or(`title.ilike.%${safeQ}%,body.ilike.%${safeQ}%`);
      }
    }

    const { data: threadsData, error } = await query;
    if (error) {
      return apiFailure(error.message, 500);
    }

    let threads = threadsData || [];

    if (!userId && !authorId && !queryStr && threads.length > 0) {
      await setCachedData(cacheKey, threads, 300);
    }

    if (userId && threads.length > 0) {
      const threadIds = threads.map((t: any) => t.id);
      const { data: upvotes } = await supabase
        .from('thread_upvotes')
        .select('thread_id')
        .eq('user_id', userId)
        .in('thread_id', threadIds);

      const upvotedSet = new Set((upvotes || []).map((u: any) => u.thread_id));
      threads = threads.map((t: any) => ({
        ...t,
        has_upvoted: upvotedSet.has(t.id),
      }));
    }

    const resp = apiSuccessSecure(threads, 200, (userId || authorId || queryStr) ? undefined : PUBLIC_CACHE_HEADERS);
    return (userId || authorId || queryStr) ? resp : putEdgeCache(request, resp, 120);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to fetch threads', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized: please sign in to create a thread', 401);
    }

    const body = await request.json();
    const { title, body: threadBody, category, product_id, productId } = body;
    const authorId = user.id;
    const linkedProductId = product_id || productId;

    if (!title || !threadBody) {
      return apiFailure('Missing required fields (title, body)', 400);
    }

    const { checkContentViolation } = await import('@/lib/supabase');
    const titleViolation = checkContentViolation(title);
    if (titleViolation.hasViolation) {
      return apiFailure(titleViolation.message || 'Content violation in thread title', 400);
    }

    const bodyViolation = checkContentViolation(threadBody);
    if (bodyViolation.hasViolation) {
      return apiFailure(bodyViolation.message || 'Content violation in thread body', 400);
    }

    const { data: newThread, error } = await supabase
      .from('threads')
      .insert({
        title,
        body: threadBody,
        category: category || 'General',
        user_id: authorId,
        product_id: linkedProductId || null,
        upvotes_count: 1,
        comments_count: 0,
      })
      .select('id, title, body, category, product_id, upvotes_count, comments_count, created_at, user:profiles(id, username, full_name, avatar_url, headline, karma_points)')
      .single();

    if (error) {
      return apiFailure(error.message, 500);
    }

    await Promise.allSettled([
      supabase.from('thread_upvotes').insert({
        thread_id: newThread.id,
        user_id: authorId,
      }),
      invalidateCachePattern('threads_'),
    ]);

    return apiSuccessSecure({ ...newThread, has_upvoted: true }, 201);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to create thread', 500);
  }
}
