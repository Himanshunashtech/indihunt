import { NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getCachedData, setCachedData } from '@/lib/redis';
import { apiSuccessSecure, apiFailure, isValidUUID } from '@/lib/api/response';
import { MOCK_PROFILES } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// GET /t/bootstrap?userId=xxx
// Returns: { profile, upvoteIds, notifCount }
// Replaces 3 separate API calls on every page load with a single parallel DB fetch
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const { searchParams } = new URL(request.url);
    const requestedUserId = searchParams.get('userId') || searchParams.get('user_id');
    if (requestedUserId && requestedUserId !== user.id) {
      return apiFailure('Forbidden', 403);
    }
    const userId = user.id;

    if (!isValidUUID(userId)) {
      const mock = MOCK_PROFILES[userId] || null;
      return apiSuccessSecure({
        profile: mock,
        upvoteIds: [],
        notifCount: 0,
      });
    }

    const cacheKey = `bootstrap:${userId}`;
    const cached = await getCachedData<{ profile: any; upvoteIds: string[]; notifCount: number }>(cacheKey);
    if (cached) return apiSuccessSecure(cached);

    const PROFILE_COLS = 'id, username, full_name, avatar_url, headline, bio, location, website, github_url, twitter_url, linkedin_url, is_maker, is_verified, karma_points, streak_count, followers_count, following_count, created_at, indie_page_enabled, indie_page_theme, onboarding_completed, role';

    // Run all 3 queries in parallel — 1 connection burst instead of 3 sequential roundtrips
    const [profileRes, upvotesRes, notifRes] = await Promise.all([
      supabase.from('profiles').select(PROFILE_COLS).eq('id', userId).maybeSingle(),
      supabase.from('upvotes').select('product_id').eq('user_id', userId).limit(2000),
      supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('read', false),
    ]);

    const result = {
      profile: profileRes.data || null,
      upvoteIds: (upvotesRes.data || []).map((u: any) => u.product_id),
      notifCount: notifRes.count || 0,
    };

    // Cache user's bootstrap state for 30 seconds
    await setCachedData(cacheKey, result, 30);
    return apiSuccessSecure(result);
  } catch (err: any) {
    return apiFailure(err?.message || 'Bootstrap failed', 500);
  }
}
