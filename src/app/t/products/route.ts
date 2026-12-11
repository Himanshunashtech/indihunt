import { NextRequest } from 'next/server';
import { createServerSupabaseClient, createPublicSupabaseClient } from '@/lib/supabase/server';
import { getCachedData, setCachedData, invalidateCache, invalidateCachePattern } from '@/lib/redis';
import { cached, bumpFeedVersion, getFeedVersion } from '@/lib/cache';
import { apiSuccessSecure, apiFailure, PUBLIC_CACHE_HEADERS } from '@/lib/api/response';
import { CATEGORY_REGISTRY } from '@/lib/categoryMatcher';
import { matchEdgeCache, putEdgeCache } from '@/lib/edge-cache';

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
  const supabase = createPublicSupabaseClient();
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
    const edgeHit = await matchEdgeCache(request);
    if (edgeHit) return edgeHit;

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
        return putEdgeCache(request, apiSuccessSecure(products, 200, PUBLIC_CACHE_HEADERS), 120);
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

    const hasAuthCookie = request.cookies
      .getAll()
      .some((c) => c.name.startsWith('sb-') || c.name.includes('auth-token') || c.name.includes('access_token'));

    // 1.5 Cached public paginated / sorted / date-filtered / maker-filtered queries (no search/checkUrl/auth)
    const isCacheablePublicQuery = !userId && !hasAuthCookie && !queryStr && !checkUrl && !full;
    if (isCacheablePublicQuery) {
      const v = await getFeedVersion();
      const qKey = `feed:v${v}:q:cat:${category ?? 'all'}:m:${makerId ?? ''}:sd:${startDate ?? ''}:ed:${endDate ?? ''}:s:${sortParam ?? ''}:p:${pageParam}:c:${cursor ?? ''}:l:${limit}`;
      const cachedResult = await cached<{ products: any[]; totalCount?: number }>(qKey, 120, async () => {
        const pubSupabase = createPublicSupabaseClient();
        let q = pubSupabase
          .from('products')
          .select(LIST_COLS, isPaginated ? { count: 'estimated' } : undefined)
          .eq('is_deleted', false);

        if (startDate) q = q.gte('created_at', startDate);
        if (endDate) q = q.lte('created_at', endDate);

        if (sortParam === 'upvotes') {
          q = q
            .order('upvotes_count', { ascending: false })
            .order('created_at', { ascending: false })
            .order('id', { ascending: true });
        } else {
          q = q.order('created_at', { ascending: false }).order('id', { ascending: true });
        }

        q = isPaginated ? q.range(from, to) : q.limit(limit);
        if (cursor) q = q.lt('created_at', cursor);
        if (makerId) q = q.eq('maker_id', makerId);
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
          if (orClauses.length > 0) q = q.or(orClauses.join(','));
          else q = q.contains('tags', [category]);
        }

        const { data: qData, count: qCount, error: qError } = await q;
        if (qError) throw qError;

        const nowTs = new Date();
        const normalizedProds = (qData || []).map((p: any) => ({
          ...(p.status === 'scheduled' && p.scheduled_for && new Date(p.scheduled_for) <= nowTs
            ? { ...p, status: 'live' }
            : p),
          has_upvoted: false,
        }));
        return { products: normalizedProds, totalCount: qCount ?? normalizedProds.length };
      });

      if (isPaginated) {
        return putEdgeCache(
          request,
          apiSuccessSecure({
            products: cachedResult.products,
            totalCount: cachedResult.totalCount ?? cachedResult.products.length,
            page,
            limit,
          }, 200, PUBLIC_CACHE_HEADERS),
          120
        );
      }
      return putEdgeCache(request, apiSuccessSecure(cachedResult.products, 200, PUBLIC_CACHE_HEADERS), 120);
    }

    // 2. Direct search, filtered, or authenticated queries
    const supabase = (userId || hasAuthCookie) ? await createServerSupabaseClient() : createPublicSupabaseClient();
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
        query = query.or(`name.ilike.%${q}%,tagline.ilike.%${q}%,description.ilike.%${q}%`);
      }
    }

    const { data, count, error } = await query;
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

    // Resolve authenticated user's upvotes via targeted batch lookup (only when auth cookie exists)
    let effectiveReqUserId = userId;
    if (!effectiveReqUserId && hasAuthCookie) {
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
      const resp = apiSuccessSecure({
        products,
        totalCount: count ?? products.length,
        page,
        limit,
      }, 200, cacheHeaders);
      return !effectiveReqUserId ? putEdgeCache(request, resp, 120) : resp;
    }

    const resp = apiSuccessSecure(products, 200, cacheHeaders);
    return !effectiveReqUserId ? putEdgeCache(request, resp, 120) : resp;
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

    const { checkContentViolation } = await import('@/lib/supabase');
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

function getTomorrowIstMidnight(): Date {
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(Date.now() + IST_OFFSET_MS);
  const tomorrowUtcMs =
    Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate() + 1, 0, 0, 0) -
    IST_OFFSET_MS;
  return new Date(tomorrowUtcMs);
}

    const worked_on_launch = body.worked_on_launch !== undefined
      ? Boolean(body.worked_on_launch)
      : (body.workedOnLaunch !== undefined ? Boolean(body.workedOnLaunch) : true);

    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    const isAdmin = callerProfile?.role === 'admin';

    const tomorrowIstMidnight = getTomorrowIstMidnight();
    let finalStatus: string;
    let finalScheduledFor: string | null = scheduled_for || null;

    if (isAdmin && status) {
      finalStatus = status;
    } else if (status === 'draft') {
      finalStatus = 'draft';
    } else {
      // Non-admin launches must be scheduled for Tomorrow 00:00 IST or later (never instant live today)
      const parsedScheduled = finalScheduledFor ? new Date(finalScheduledFor) : null;
      if (!parsedScheduled || Number.isNaN(parsedScheduled.getTime()) || parsedScheduled < tomorrowIstMidnight) {
        finalScheduledFor = tomorrowIstMidnight.toISOString();
      }
      finalStatus = 'scheduled';
    }

    const isScheduled = finalStatus === 'scheduled';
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
        scheduled_for: finalScheduledFor,
        status: finalStatus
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

