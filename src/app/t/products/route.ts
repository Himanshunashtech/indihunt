import { NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getCachedData, setCachedData, invalidateCache, invalidateCachePattern } from '@/lib/redis';
import { cached, bumpFeedVersion, getFeedVersion } from '@/lib/cache';
import { apiSuccessSecure, apiFailure, PUBLIC_CACHE_HEADERS } from '@/lib/api/response';
import { checkContentViolation } from '@/lib/supabase';
import { CATEGORY_REGISTRY } from '@/lib/categoryMatcher';

export const dynamic = 'force-dynamic';

// Feed list columns — only what ProductItem card actually renders
const LIST_COLS =
  'id,name,tagline,logo_url,website_url,scheduled_for,tags,status,created_at,upvotes_count,comments_count,quality_score,featured,country,pricing_type,is_open_source,is_student_project,is_deleted,maker_id,worked_on_launch,makers,maker:profiles!maker_id(id,username,full_name,avatar_url,headline,is_maker,is_verified)';
const FULL_COLS =
  '*, maker:profiles!maker_id(id, username, full_name, avatar_url, is_maker, karma_points, streak_count)';
const MAX_LIMIT = 300;

function normalizeUrl(raw: string): string {
  if (!raw) return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//i, '')
    .replace(/^\/\//, '')
    .replace(/^www\./i, '')
    .split('?')[0]
    .split('#')[0]
    .trim()
    .replace(/\/+/g, '/')
    .replace(/\/+$/, '');
}

async function fetchFeed({ category, makerId, cursor, limit }: { category?: string | null; makerId?: string | null; cursor?: string | null; limit: number }) {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from('products')
    .select(LIST_COLS)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (cursor) query = query.lt('created_at', cursor);
  if (makerId) query = query.eq('maker_id', makerId);
  if (category) query = query.contains('tags', [category]);

  const { data, error } = await query;
  if (error) throw error;

  const now = new Date();
  return (data || []).map((p: any) =>
    p.status === 'scheduled' && p.scheduled_for && new Date(p.scheduled_for) <= now
      ? { ...p, status: 'live' }
      : p
  );
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const category = searchParams.get('category');
    const queryStr = searchParams.get('q') || searchParams.get('search');
    const checkUrl = searchParams.get('check_url') || searchParams.get('url');
    const cursor = searchParams.get('cursor');
    const full = searchParams.get('full') === 'true';
    const makerId = searchParams.get('makerId') || searchParams.get('maker_id');
    const startDate = searchParams.get('startDate') || searchParams.get('start_date');
    const endDate = searchParams.get('endDate') || searchParams.get('end_date');
    const pageParam = parseInt(searchParams.get('page') || '0', 10);
    const sortParam = searchParams.get('sort');
    const isPaginated = pageParam > 0;
    const page = isPaginated ? Math.max(1, pageParam) : 1;

    const requested = parseInt(searchParams.get('limit') || (cursor ? '20' : (isPaginated ? '20' : '100')), 10);
    let limit = Math.min(Number.isFinite(requested) && requested > 0 ? requested : (isPaginated ? 20 : 100), MAX_LIMIT);
    if (queryStr || checkUrl) limit = Math.min(limit, 50);

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    // 1. Shared Public Feed (fast path with versioned caching)
    const isPublicFeed = !queryStr && !checkUrl && !full && !makerId && !isPaginated && !sortParam && !startDate && !endDate;
    if (isPublicFeed) {
      const v = await getFeedVersion();
      const cacheKey = `feed:v${v}:cat:${category ?? 'all'}:cursor:${cursor ?? '0'}:lim:${limit}`;
      const products = await cached<any[]>(cacheKey, 60, () => fetchFeed({ category, cursor, limit }));

      if (!userId) {
        return apiSuccessSecure(products, 200, PUBLIC_CACHE_HEADERS);
      }

      // If authenticated user requested feed, augment with cached user upvotes
      const upvotesKey = `upvotes:user:${userId}`;
      let upvoteIds = await getCachedData<string[]>(upvotesKey);
      let set: Set<string>;
      if (upvoteIds) {
        set = new Set(upvoteIds);
      } else if (products.length > 0) {
        const supabase = await createServerSupabaseClient();
        const productIds = products.map((p: any) => p.id).filter(Boolean);
        const { data: upvotes } = await supabase
          .from('upvotes')
          .select('product_id')
          .eq('user_id', userId)
          .in('product_id', productIds);
        set = new Set((upvotes || []).map((u: any) => u.product_id));
      } else {
        set = new Set();
      }
      const userProducts = products.map((p: any) => ({ ...p, has_upvoted: set.has(p.id) }));
      return apiSuccessSecure(userProducts, 200, { 'Cache-Control': 'private, no-store, max-age=0' });
    }

    // 2. Direct search, filtered, or paginated queries
    const supabase = await createServerSupabaseClient();
    const selectCols = checkUrl ? 'id, name, website_url, is_deleted' : (full ? FULL_COLS : LIST_COLS);
    let query = supabase
      .from('products')
      .select(selectCols, isPaginated ? { count: 'estimated' } : undefined)
      .eq('is_deleted', false);

    if (startDate) {
      query = query.gte('created_at', startDate);
    }
    if (endDate) {
      query = query.lte('created_at', endDate);
    }

    if (sortParam === 'upvotes') {
      query = query
        .order('upvotes_count', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: true });
    } else {
      query = query.order('created_at', { ascending: false }).order('id', { ascending: true });
    }

    if (isPaginated) {
      query = query.range(from, to);
    } else {
      query = query.limit(limit);
    }

    if (cursor) query = query.lt('created_at', cursor);
    if (makerId) query = query.eq('maker_id', makerId);
    if (category && category !== 'all' && category !== 'All Categories') {
      const slugKey = category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const catMeta = CATEGORY_REGISTRY[slugKey] ||
                      Object.values(CATEGORY_REGISTRY).find(c => c.name.toLowerCase() === category.toLowerCase() || c.slug === slugKey);

      const aliases = catMeta ? Array.from(new Set([category, catMeta.name, catMeta.slug, ...catMeta.aliases])) : [category];

      const orClauses: string[] = [];
      aliases.slice(0, 8).forEach(a => {
        if (!a) return;
        orClauses.push(`tags.cs.{${a}}`);
        if (a.toLowerCase() !== a) orClauses.push(`tags.cs.{${a.toLowerCase()}}`);
        const cap = a.charAt(0).toUpperCase() + a.slice(1);
        if (cap !== a && cap !== a.toLowerCase()) orClauses.push(`tags.cs.{${cap}}`);
      });

      if (orClauses.length > 0) {
        query = query.or(orClauses.join(','));
      } else {
        query = query.contains('tags', [category]);
      }
    }
    if (checkUrl) {
      const safeUrl = normalizeUrl(checkUrl).replace(/[%,()*\\]/g, '');
      if (safeUrl) {
        query = query.or(`website_url.ilike.%${safeUrl}%`);
      }
    } else if (queryStr) {
      const q = queryStr.replace(/[%,()*\\]/g, ' ').trim();
      if (q) {
        query = query.textSearch('search_vector', q, { type: 'websearch' });
      }
    }

    let { data, count, error } = await query;
    if (error && queryStr && (error.code === '42703' || error.message?.includes('search_vector'))) {
      const q = queryStr.replace(/[%,()*\\]/g, ' ').trim();
      let fbQuery = supabase
        .from('products')
        .select(selectCols, isPaginated ? { count: 'estimated' } : undefined)
        .eq('is_deleted', false);
      if (startDate) fbQuery = fbQuery.gte('created_at', startDate);
      if (endDate) fbQuery = fbQuery.lte('created_at', endDate);
      fbQuery = sortParam === 'upvotes'
        ? fbQuery.order('upvotes_count', { ascending: false }).order('created_at', { ascending: false }).order('id', { ascending: true })
        : fbQuery.order('created_at', { ascending: false }).order('id', { ascending: true });
      fbQuery = isPaginated ? fbQuery.range(from, to) : fbQuery.limit(limit);
      if (cursor) fbQuery = fbQuery.lt('created_at', cursor);
      if (makerId) fbQuery = fbQuery.eq('maker_id', makerId);
      if (q) fbQuery = fbQuery.or(`name.ilike.%${q}%,tagline.ilike.%${q}%,description.ilike.%${q}%`);
      const fbRes = await fbQuery;
      data = fbRes.data;
      count = fbRes.count;
      error = fbRes.error;
    }
    if (error) {
      console.error('[GET /t/products]', error.message);
      return apiFailure(error.message, 500);
    }
    const now = new Date();
    let products: any[] = (data || []).map((p: any) =>
      p.status === 'scheduled' && p.scheduled_for && new Date(p.scheduled_for) <= now
        ? { ...p, status: 'live' }
        : p
    );

    // Resolve authenticated user's upvotes via targeted batch lookup
    let effectiveReqUserId = userId;
    if (!effectiveReqUserId) {
      const { data: authData } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
      effectiveReqUserId = authData?.user?.id || null;
    }

    if (effectiveReqUserId && products.length > 0) {
      const pageProductIds = products.map((p: any) => p.id).filter(Boolean);
      const { data: userUpvotes } = await supabase
        .from('upvotes')
        .select('product_id')
        .eq('user_id', effectiveReqUserId)
        .in('product_id', pageProductIds);

      const upvotedSet = new Set((userUpvotes || []).map((u: any) => u.product_id));
      products = products.map((p: any) => ({
        ...p,
        has_upvoted: upvotedSet.has(p.id),
      }));
    } else {
      products = products.map((p: any) => ({
        ...p,
        has_upvoted: false,
      }));
    }

    const cacheHeaders = !effectiveReqUserId
      ? PUBLIC_CACHE_HEADERS
      : { 'Cache-Control': 'private, no-store, max-age=0' };

    if (isPaginated) {
      return apiSuccessSecure({
        products,
        totalCount: count ?? products.length,
        page,
        limit,
      }, 200, cacheHeaders);
    }

    return apiSuccessSecure(products, 200, cacheHeaders);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to fetch products', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized: please sign in to launch a product', 401);
    }

    const body = await request.json();
    const { name, tagline, description, website_url, logo_url, screenshots, maker_id: bodyMakerId, tags, scheduled_for, status } = body;

    if (bodyMakerId && bodyMakerId !== user.id) {
      return apiFailure('Forbidden: maker_id mismatch', 403);
    }
    const maker_id = user.id;

    if (!name || !tagline || !website_url) {
      return apiFailure('Missing required fields (name, tagline, website_url)', 400);
    }

    const nameV = checkContentViolation(name);
    if (nameV.hasViolation) return apiFailure(nameV.message || 'Content violation in product name', 400);

    const tagV = checkContentViolation(tagline);
    if (tagV.hasViolation) return apiFailure(tagV.message || 'Content violation in product tagline', 400);

    if (description) {
      const descV = checkContentViolation(description);
      if (descV.hasViolation) return apiFailure(descV.message || 'Content violation in description', 400);
    }

    // Check for duplicate products strictly by normalized URL
    const normSubmitted = normalizeUrl(website_url);

    if (normSubmitted) {
      const { data: existingProds } = await supabase
        .from('products')
        .select('id, name, website_url, is_deleted')
        .ilike('website_url', `%${normSubmitted}%`)
        .limit(50);

      if (existingProds && existingProds.length > 0) {
        const duplicate = existingProds.find((p: any) => {
          if (p.is_deleted) return false;
          const normExisting = normalizeUrl(p.website_url || '');
          return normExisting === normSubmitted;
        });

        if (duplicate) {
          return apiFailure(`This product (${duplicate.name}) has already been launched on IndiHunt!`, 409);
        }
      }
    }

    const worked_on_launch = body.worked_on_launch !== undefined
      ? Boolean(body.worked_on_launch)
      : (body.workedOnLaunch !== undefined ? Boolean(body.workedOnLaunch) : true);

    const isScheduled = Boolean(
      status === 'scheduled' || (scheduled_for && new Date(scheduled_for) > new Date())
    );
    const initialUpvotes = isScheduled ? 0 : 1;

    const { data: newProduct, error } = await supabase
      .from('products')
      .insert({
        name,
        tagline,
        description: description || '',
        website_url,
        logo_url: logo_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=120&h=120&q=80',
        screenshots: screenshots || [],
        maker_id,
        worked_on_launch,
        pricing_type: body.pricing_type || 'free',
        promo_offer: body.promo_offer || null,
        promo_code: body.promo_code || null,
        promo_expiry: body.promo_expiry || null,
        video_url: body.video_url || null,
        demo_url: body.demo_url || null,
        funding_type: body.funding_type || null,
        is_open_source: body.is_open_source || false,
        github_url: body.github_url || null,
        is_student_project: body.is_student_project || false,
        school: body.school || null,
        additional_urls: body.additional_urls || [],
        twitter_url: body.twitter_url || null,
        country: body.country || 'Global',
        tags: tags || ['SaaS'],
        upvotes_count: initialUpvotes,
        comments_count: 0,
        scheduled_for: scheduled_for || null,
        status: status || (isScheduled ? 'scheduled' : 'live')
      })
      .select('*, maker:profiles!maker_id(id, username, full_name, avatar_url, bio, headline, website, twitter_url, karma_points, streak_count, is_maker)')
      .single();

    if (error) {
      return apiFailure(error.message, 500);
    }

    if (Array.isArray(body.makers) && body.makers.length > 0) {
      try {
        const memberInserts = body.makers.map((uId: string) => ({
          product_id: newProduct.id,
          user_id: uId,
          role: 'maker'
        }));
        await supabase.from('product_members').insert(memberInserts);
      } catch {}
    }

    if (!isScheduled) {
      await supabase.from('upvotes').insert({
        product_id: newProduct.id,
        user_id: maker_id
      });
    }

    await Promise.all([
      invalidateCachePattern('redis_products_'),
      invalidateCache('public_products'),
      invalidateCache('product_slug_map'),
      bumpFeedVersion(),
    ]);

    return apiSuccessSecure({ ...newProduct, has_upvoted: !isScheduled }, 201);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to create product', 500);
  }
}

