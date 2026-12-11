import { NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getCachedData, setCachedData } from '@/lib/redis';
import { apiSuccessSecure, apiFailure, PUBLIC_CACHE_HEADERS } from '@/lib/api/response';
import { matchEdgeCache, putEdgeCache } from '@/lib/edge-cache';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const edgeHit = await matchEdgeCache(request);
    if (edgeHit) return edgeHit;

    const cacheKey = 'redis_stats_pulse_v2';
    const cachedStats = await getCachedData<any>(cacheKey);

    if (cachedStats) {
      return putEdgeCache(request, apiSuccessSecure(cachedStats, 200, PUBLIC_CACHE_HEADERS), 300);
    }

    const supabase = await createServerSupabaseClient();
    const SPOTLIGHT_COLUMNS = 'id, username, full_name, avatar_url, headline, bio, location, karma_points, streak_count, is_maker';

    const [makersRes, upvotesRes, threadsRes, productsRes, locationsRes, viewsRes, spotlightRes] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('upvotes').select('id', { count: 'exact', head: true }),
      supabase.from('threads').select('category').limit(200),
      supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_deleted', false),
      supabase.from('profiles').select('location').not('location', 'is', null).limit(500),
      supabase.from('products').select('views_count').eq('is_deleted', false).limit(500),
      supabase.from('profiles').select(SPOTLIGHT_COLUMNS).eq('username', 'vikram_singh').maybeSingle(),
    ]);

    const uniqueCats = new Set((threadsRes.data || []).map((t: any) => (t.category || '').toLowerCase()).filter(Boolean));
    const uniqueCities = new Set(
      (locationsRes.data || [])
        .map((l: any) => (l.location || '').split(',')[0].trim().toLowerCase())
        .filter(Boolean)
    );

    let spotlightMaker = spotlightRes.data;
    if (!spotlightMaker) {
      const fallbackRes = await supabase.from('profiles').select(SPOTLIGHT_COLUMNS).eq('is_maker', true).limit(1).maybeSingle();
      spotlightMaker = fallbackRes.data || null;
    }

    const pCount = productsRes.count ?? 0;
    const mCount = makersRes.count ?? 0;
    const uCount = upvotesRes.count ?? 0;
    const cCount = uniqueCities.size;
    const totalViews = (viewsRes.data || []).reduce((sum: number, row: any) => sum + Number(row.views_count || 0), 0);

    const resultStats = {
      activeMakers: mCount,
      upvotesCount: uCount,
      categoriesCount: uniqueCats.size,
      productsCount: pCount,
      citiesCount: cCount,
      monthlyVisitors: totalViews,
      spotlightMaker,
    };

    await setCachedData(cacheKey, resultStats, 600);

    return putEdgeCache(request, apiSuccessSecure(resultStats, 200, PUBLIC_CACHE_HEADERS), 300);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to fetch pulse stats', 500);
  }
}
