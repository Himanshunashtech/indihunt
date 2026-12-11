import { NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getCachedData, setCachedData, invalidateCache, invalidateCachePattern } from '@/lib/redis';
import { cached, bumpFeedVersion } from '@/lib/cache';
import { apiSuccessSecure, apiFailure, PUBLIC_CACHE_HEADERS } from '@/lib/api/response';
import { getProductSlug } from '@/lib/slug';
import { matchEdgeCache, putEdgeCache } from '@/lib/edge-cache';

export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DETAIL_COLUMNS =
  '*, maker:profiles!maker_id(id, username, full_name, avatar_url, bio, headline, website, twitter_url, karma_points, streak_count, is_maker)';

const ALLOWED = [
  'name', 'tagline', 'description', 'website_url', 'logo_url', 'screenshots',
  'twitter_url', 'facebook_url', 'instagram_url', 'linkedin_url', 'medium_url',
  'github_url', 'video_url', 'show_pre_launch', 'worked_on_launch', 'funding_type',
  'status', 'scheduled_for', 'pricing_type', 'promo_offer', 'promo_code',
  'promo_expiry', 'country', 'is_open_source', 'is_student_project', 'tags',
  'shoutout_names', 'shoutout_notes'
];

async function fetchProductByKey(key: string) {
  const supabase = await createServerSupabaseClient();
  const isUuid = UUID_RE.test(key);

  if (isUuid) {
    const { data } = await supabase
      .from('products')
      .select(DETAIL_COLUMNS)
      .eq('id', key)
      .eq('is_deleted', false)
      .maybeSingle();
    return data || null;
  }

  const decodedKey = decodeURIComponent(key).toLowerCase().trim();
  const safeSlugKey = decodedKey.replace(/[%,()*\\]/g, '');
  const normalizedKey = decodedKey.replace(/[^a-z0-9]/g, '');
  const cleanSearch = decodedKey.replace(/[-_.]+/g, ' ').trim();

  // Stage 0: Direct indexed lookup on slug or previous_slugs
  if (safeSlugKey) {
    const { data: slugMatch } = await supabase
      .from('products')
      .select(DETAIL_COLUMNS)
      .eq('is_deleted', false)
      .or(`slug.eq.${safeSlugKey},previous_slugs.cs.{${safeSlugKey}}`)
      .limit(1)
      .maybeSingle();

    if (slugMatch) {
      return slugMatch;
    }
  }

  let candidates: any[] = [];

  // Stage 1: Try direct substring or word pattern
  const words = decodedKey.split(/[-_.\s]+/).filter(Boolean);
  const searchPatterns = [
    cleanSearch,
    words.length > 1 ? words.join('%') : null,
    decodedKey.length >= 3 ? decodedKey.slice(0, 4) : null,
  ].filter(Boolean) as string[];

  for (const pattern of searchPatterns) {
    const { data: matched } = await supabase
      .from('products')
      .select(DETAIL_COLUMNS)
      .eq('is_deleted', false)
      .ilike('name', `%${pattern}%`)
      .limit(20);

    if (matched && matched.length > 0) {
      candidates = matched;
      break;
    }
  }

  // Stage 2: Fallback to recent 50 active products
  if (!candidates.length) {
    const { data: recent } = await supabase
      .from('products')
      .select(DETAIL_COLUMNS)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .limit(50);
    candidates = recent || [];
  }

  // Exact matching against candidates
  const exact = candidates.find((p: any) => {
    const slug = getProductSlug(p.name || '').toLowerCase();
    const raw = (p.name || '').toLowerCase().trim();
    const alphanumeric = raw.replace(/[^a-z0-9]/g, '');
    const customSlug = ((p as any).slug || '').toLowerCase();

    return (
      p.id === key ||
      slug === decodedKey ||
      raw === decodedKey ||
      customSlug === decodedKey ||
      alphanumeric === normalizedKey ||
      slug.replace(/-/g, '') === normalizedKey
    );
  });

  return exact || null;
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const edgeHit = await matchEdgeCache(request);
    if (edgeHit) return edgeHit;

    const { id } = await params;
    const userId = new URL(request.url).searchParams.get('userId');
    const key = decodeURIComponent(id).toLowerCase().trim();

    const cacheKey = `product_detail_${key}`;
    const product = await cached<any | null>(cacheKey, 60, () => fetchProductByKey(key));

    if (!product || product.is_deleted) {
      return apiFailure('Product not found', 404);
    }

    let hasUpvoted = false;
    if (userId) {
      const upvotesKey = `upvotes:user:${userId}`;
      const upvoteIds = await getCachedData<string[]>(upvotesKey);
      if (upvoteIds) {
        hasUpvoted = new Set(upvoteIds).has(product.id);
      } else {
        const supabase = await createServerSupabaseClient();
        const { data: upvoteRow } = await supabase
          .from('upvotes')
          .select('product_id')
          .eq('user_id', userId)
          .eq('product_id', product.id)
          .maybeSingle();
        hasUpvoted = Boolean(upvoteRow);
      }
    }

    const resp = apiSuccessSecure({ ...product, has_upvoted: hasUpvoted }, 200, userId ? undefined : PUBLIC_CACHE_HEADERS);
    return userId ? resp : putEdgeCache(request, resp, 120);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to fetch product', 500);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return handleUpdate(request, params);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return handleUpdate(request, params);
}

async function verifyProductOwnership(supabase: any, productId: string, userId: string) {
  const [{ data: existing }, { data: caller }] = await Promise.all([
    supabase.from('products').select('id, maker_id').eq('id', productId).maybeSingle(),
    supabase.from('profiles').select('role').eq('id', userId).maybeSingle(),
  ]);
  if (!existing) return { error: apiFailure('Product not found', 404) };
  if (existing.maker_id !== userId && caller?.role !== 'admin') {
    return { error: apiFailure('Forbidden', 403) };
  }
  return { error: null };
}

async function handleUpdate(
  request: NextRequest,
  params: Promise<{ id: string }>
) {
  try {
    const edgeHit = await matchEdgeCache(request);
    if (edgeHit) return edgeHit;

    const { id } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const { error: ownerErr } = await verifyProductOwnership(supabase, id, user.id);
    if (ownerErr) return ownerErr;

    const body = await request.json().catch(() => ({}));

    const { checkContentViolation } = await import('@/lib/supabase');
    if (body.name) {
      const v = checkContentViolation(body.name);
      if (v.hasViolation) return apiFailure(v.message || 'Content violation in product name', 400);
    }
    if (body.tagline) {
      const v = checkContentViolation(body.tagline);
      if (v.hasViolation) return apiFailure(v.message || 'Content violation in product tagline', 400);
    }
    if (body.description) {
      const v = checkContentViolation(body.description);
      if (v.hasViolation) return apiFailure(v.message || 'Content violation in description', 400);
    }

    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    const isAdmin = callerProfile?.role === 'admin';

    const patch = Object.fromEntries(Object.entries(body).filter(([k]) => ALLOWED.includes(k)));
    if (!isAdmin) {
      // Prevent makers from bypassing the launch queue by PATCHing status to 'live' or backdating scheduled_for
      if (patch.status && patch.status !== 'draft' && patch.status !== 'scheduled') {
        delete patch.status;
      }
      if (patch.scheduled_for !== undefined) {
        const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
        const istNow = new Date(Date.now() + IST_OFFSET_MS);
        const tomorrowIst = new Date(
          Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate() + 1, 0, 0, 0) -
            IST_OFFSET_MS
        );
        const requestedDate = new Date(String(patch.scheduled_for));
        if (Number.isNaN(requestedDate.getTime()) || requestedDate < tomorrowIst) {
          patch.scheduled_for = tomorrowIst.toISOString();
        }
      }
    }

    const { data: updated, error } = await supabase
      .from('products')
      .update(patch)
      .eq('id', id)
      .select(DETAIL_COLUMNS)
      .single();

    if (error) {
      return apiFailure(error.message, 500);
    }

    await Promise.all([
      invalidateCachePattern('redis_products_'),
      invalidateCache('public_products'),
      invalidateCache('product_slug_map'),
      invalidateCache(`product_detail_${id.toLowerCase()}`),
      updated?.id ? invalidateCache(`product_detail_${updated.id.toLowerCase()}`) : Promise.resolve(),
      updated?.name ? invalidateCache(`product_detail_${getProductSlug(updated.name).toLowerCase()}`) : Promise.resolve(),
      bumpFeedVersion(),
    ]);

    return apiSuccessSecure(updated);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to update product', 500);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const isUuid = UUID_RE.test(id);
    if (!isUuid) {
      return apiFailure('Invalid product ID', 400);
    }

    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const { error: ownerErr } = await verifyProductOwnership(supabase, id, user.id);
    if (ownerErr) return ownerErr;

    const { error } = await supabase.from('products').delete().eq('id', id);

    if (error) {
      return apiFailure(error.message, 500);
    }

    await Promise.all([
      invalidateCachePattern('redis_products_'),
      invalidateCache('public_products'),
      invalidateCache('product_slug_map'),
      invalidateCache(`product_detail_${id.toLowerCase()}`),
      bumpFeedVersion(),
    ]);

    return apiSuccessSecure({ deleted: true }, 200);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to delete product', 500);
  }
}

