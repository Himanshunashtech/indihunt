import { unstable_cache } from 'next/cache';
import { createPublicSupabaseClient } from '@/lib/supabase/server';
import { cached, getFeedVersion } from '@/lib/cache';
import { getISTStartOfDay, compareProductsForRanking } from '@/lib/ranking';
import type { BillboardAd, Product, ProductRankDetails, Thread } from '@/types';

export { getISTStartOfDay, compareProductsForRanking };

const BILLBOARD_COLS =
  'id, title, image_url, destination_url, is_active, created_at, updated_at, views_count, clicks_count';

async function fetchHomeProductsUncached(limit: number): Promise<Product[]> {
  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('products')
      .select(
        'id,name,tagline,logo_url,website_url,tags,status,scheduled_for,created_at,upvotes_count,comments_count,quality_score,featured,featured_at,editor_pick,never_feature,country,pricing_type,is_open_source,is_deleted,maker_id,worked_on_launch,maker:profiles!maker_id(id,username,full_name,avatar_url,headline,is_maker,is_verified)'
      )
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error || !data || data.length === 0) return [];

    const now = new Date();
    return data.map((p: any) =>
      p.status === 'scheduled' && p.scheduled_for && new Date(p.scheduled_for) <= now
        ? { ...p, status: 'live' }
        : p
    ) as Product[];
  } catch {
    return [];
  }
}

const getHomeProductsNextCached = unstable_cache(
  async (limit: number) => fetchHomeProductsUncached(limit),
  ['home-products-direct-v1'],
  { revalidate: 300, tags: ['products', 'home-products'] }
);

export async function getHomeProductsDirect(limit: number = 30): Promise<Product[]> {
  try {
    const v = await getFeedVersion();
    return await cached(`home:products:v${v}:l${limit}`, 300, () =>
      getHomeProductsNextCached(limit)
    );
  } catch {
    return [];
  }
}

async function fetchHomeThreadsUncached(limit: number): Promise<Thread[]> {
  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('threads')
      .select(
        'id,title,body,user_id,upvotes_count,comments_count,category,created_at,product_id,user:profiles(id,username,full_name,avatar_url,is_maker,is_verified)'
      )
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error || !data || data.length === 0) return [];

    return data.map((t: any) => ({
      ...t,
      user: Array.isArray(t.user) ? t.user[0] : t.user,
    })) as Thread[];
  } catch {
    return [];
  }
}

const getHomeThreadsNextCached = unstable_cache(
  async (limit: number) => fetchHomeThreadsUncached(limit),
  ['home-threads-direct-v1'],
  { revalidate: 300, tags: ['threads'] }
);

export async function getHomeThreadsDirect(limit: number = 10): Promise<Thread[]> {
  try {
    return await cached(`home:threads:l${limit}`, 300, () =>
      getHomeThreadsNextCached(limit)
    );
  } catch {
    return [];
  }
}

async function fetchHomeBillboardsUncached(): Promise<BillboardAd[]> {
  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('billboard_ads')
      .select(BILLBOARD_COLS)
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (!error && data && data.length > 0) {
      return data as unknown as BillboardAd[];
    }
  } catch {
    // Fallback handled by caller
  }
  return [];
}

const getHomeBillboardsNextCached = unstable_cache(
  async () => fetchHomeBillboardsUncached(),
  ['home-billboards-direct-v2'],
  { revalidate: 300, tags: ['billboards'] }
);

export async function getHomeBillboardsDirect(): Promise<BillboardAd[]> {
  try {
    return await cached('home:billboards:v2', 300, () =>
      getHomeBillboardsNextCached()
    );
  } catch {
    return [];
  }
}

export async function getProductRankServerDirect(targetProduct: Product): Promise<{
  rankDetails: ProductRankDetails;
  similarProducts: Product[];
}> {
  if (!targetProduct) {
    return {
      rankDetails: {
        rank: null,
        rankLabel: 'Day Rank',
        isTopHunt: false,
        cohortProducts: [],
        prevProd: null,
        nextProd: null,
      },
      similarProducts: [],
    };
  }

  const now = new Date();
  const startOfToday = getISTStartOfDay(now);
  const startOfYesterday = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);
  const oneWeekAgo = new Date(startOfToday.getTime() - 7 * 24 * 60 * 60 * 1000);
  const oneMonthAgo = new Date(startOfToday.getTime() - 30 * 24 * 60 * 60 * 1000);

  const isScheduled = !!(
    targetProduct.status === 'scheduled' &&
    targetProduct.scheduled_for &&
    new Date(targetProduct.scheduled_for) > now
  );
  const targetLaunchDate = targetProduct.scheduled_for
    ? new Date(targetProduct.scheduled_for)
    : new Date(targetProduct.created_at);

  let rankLabel = 'Day Rank';
  let cohortStart: Date | null = null;
  let cohortEnd: Date | null = null;

  if (isScheduled) {
    rankLabel = 'Upcoming';
  } else if (targetLaunchDate >= startOfToday) {
    rankLabel = 'Day Rank';
    cohortStart = startOfToday;
  } else if (targetLaunchDate >= startOfYesterday && targetLaunchDate < startOfToday) {
    rankLabel = 'Day Rank';
    cohortStart = startOfYesterday;
    cohortEnd = startOfToday;
  } else if (targetLaunchDate >= oneWeekAgo && targetLaunchDate < startOfYesterday) {
    rankLabel = 'Week Rank';
    cohortStart = oneWeekAgo;
    cohortEnd = startOfYesterday;
  } else if (targetLaunchDate >= oneMonthAgo && targetLaunchDate < oneWeekAgo) {
    rankLabel = 'Month Rank';
    cohortStart = oneMonthAgo;
    cohortEnd = oneWeekAgo;
  } else {
    rankLabel = 'All-Time';
  }

  const primaryTag =
    Array.isArray(targetProduct.tags) && targetProduct.tags.length > 0
      ? targetProduct.tags[0]
      : targetProduct.category;

  const cohortKey = isScheduled
    ? 'cohort:scheduled'
    : cohortStart && cohortEnd
      ? `cohort:${rankLabel}:${cohortStart.toISOString().slice(0, 13)}:${cohortEnd.toISOString().slice(0, 13)}`
      : cohortStart
        ? `cohort:${rankLabel}:${cohortStart.toISOString().slice(0, 13)}`
        : 'cohort:all_time';

  const fetchCohort = () =>
    cached<Product[]>(cohortKey, 300, async () => {
      const supabase = createPublicSupabaseClient();
      let cohortQuery = supabase
        .from('products')
        .select(
          'id, name, tagline, logo_url, website_url, tags, status, scheduled_for, created_at, upvotes_count, comments_count, quality_score, featured, country, pricing_type, is_open_source, is_deleted, maker_id, worked_on_launch, maker:profiles!maker_id(id, username, full_name, avatar_url, headline, is_maker, is_verified)'
        )
        .eq('is_deleted', false);

      if (isScheduled) {
        cohortQuery = cohortQuery
          .eq('status', 'scheduled')
          .gt('scheduled_for', now.toISOString())
          .order('scheduled_for', { ascending: true })
          .limit(25);
      } else if (cohortStart && cohortEnd) {
        cohortQuery = cohortQuery
          .gte('created_at', cohortStart.toISOString())
          .lt('created_at', cohortEnd.toISOString())
          .order('upvotes_count', { ascending: false })
          .limit(30);
      } else if (cohortStart) {
        cohortQuery = cohortQuery
          .gte('created_at', cohortStart.toISOString())
          .order('upvotes_count', { ascending: false })
          .limit(30);
      } else {
        cohortQuery = cohortQuery.order('upvotes_count', { ascending: false }).limit(20);
      }

      const { data } = await cohortQuery;
      return (data as unknown as Product[]) || [];
    });

  const fetchSimilar = () => {
    if (!primaryTag) return Promise.resolve([] as Product[]);
    return cached<Product[]>(`similar:tag:${String(primaryTag).toLowerCase()}`, 300, async () => {
      const supabase = createPublicSupabaseClient();
      const { data } = await supabase
        .from('products')
        .select('id, name, tagline, logo_url, tags, upvotes_count')
        .eq('is_deleted', false)
        .contains('tags', [primaryTag])
        .order('upvotes_count', { ascending: false })
        .limit(6);
      return (data as unknown as Product[]) || [];
    });
  };

  let cohortProducts: Product[] = [];
  let similarProducts: Product[] = [];

  try {
    const [cohortData, simData] = await Promise.all([
      fetchCohort().catch(() => [] as Product[]),
      fetchSimilar().catch(() => [] as Product[]),
    ]);
    cohortProducts = cohortData;
    similarProducts = simData.filter((p) => p.id !== targetProduct.id).slice(0, 3);
  } catch {
    // Gracefully fallback to empty arrays
  }

  const pool = cohortProducts.some((p) => p.id === targetProduct.id)
    ? cohortProducts
    : [targetProduct, ...cohortProducts];

  pool.sort(compareProductsForRanking);
  const rankIdx = pool.findIndex((p) => p.id === targetProduct.id);
  const rank = rankIdx !== -1 ? rankIdx + 1 : 1;
  const isTopHunt = rank === 1 && rankLabel === 'Day Rank';

  return {
    rankDetails: {
      rank,
      rankLabel,
      isTopHunt,
      cohortProducts: pool,
      prevProd: rankIdx > 0 ? pool[rankIdx - 1] : null,
      nextProd: rankIdx >= 0 && rankIdx < pool.length - 1 ? pool[rankIdx + 1] : null,
    },
    similarProducts,
  };
}
