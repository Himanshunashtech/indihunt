import { NextRequest } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { invalidateCache } from '@/lib/redis';
import { apiSuccessSecure, apiFailure } from '@/lib/api/response';

export const dynamic = 'force-dynamic';

const ALLOWED_CAMPAIGN_FIELDS = [
  'product_id', 'name', 'headline', 'description', 'destination_url', 'logo_url',
  'placement_product_pages', 'placement_search', 'placement_category', 'placement_forums',
  'target_device', 'target_country', 'status',
];

function pickAllowedFields(source: Record<string, any>) {
  const out: Record<string, any> = {};
  for (const key of ALLOWED_CAMPAIGN_FIELDS) {
    if (key in source) out[key] = source[key];
  }
  return out;
}

async function getAuthContext() {
  const userClient = await createServerSupabaseClient();
  const { data: { user }, error } = await userClient.auth.getUser();
  if (error || !user) return { userClient, user: null, isAdmin: false };
  const { data: profile } = await userClient
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();
  return { userClient, user, isAdmin: profile?.role === 'admin' };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === 'true';

    const { userClient, user, isAdmin } = await getAuthContext();
    if (!user) {
      return apiFailure('Unauthorized', 401);
    }

    let supabase: any = userClient;
    if (isAdmin) {
      try {
        supabase = createAdminSupabaseClient();
      } catch {
        supabase = userClient;
      }
    }

    let query = supabase
      .from('ad_campaigns')
      .select('*, user:profiles!user_id(username, full_name)')
      .order('created_at', { ascending: false })
      .limit(100);

    if (!(isAdmin && all)) {
      query = query.eq('user_id', user.id);
    }

    const { data, error } = await query;
    if (error) {
      let fbQuery = supabase
        .from('ad_campaigns')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (!(isAdmin && all)) {
        fbQuery = fbQuery.eq('user_id', user.id);
      }
      const { data: fbData, error: fbErr } = await fbQuery;
      if (fbErr) return apiFailure(fbErr.message, 500);
      return apiSuccessSecure(fbData || []);
    }

    return apiSuccessSecure(data || []);
  } catch (err: any) {
    return apiFailure(err?.message || 'Failed to fetch ad campaigns', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userClient, user } = await getAuthContext();
    if (!user) {
      return apiFailure('Unauthorized', 401);
    }

    const body = await request.json();
    const rawBudget = Number(body.total_budget);
    const budget = !isNaN(rawBudget) && rawBudget >= 0 ? rawBudget : 1000;
    const cpmRate = Number(body.cpm_rate) > 0 ? Number(body.cpm_rate) : 10.00;
    const targetImpressions = Number(body.target_impressions) > 0
      ? Number(body.target_impressions)
      : (budget > 0 ? Math.round((budget / cpmRate) * 1000) : 50000);

    const newCampFields = {
      ...pickAllowedFields(body),
      user_id: user.id,
      total_budget: budget,
      daily_limit: Math.min(Number(body.daily_limit) || 10, Math.max(budget, 10)),
      cpm_rate: cpmRate,
      target_impressions: targetImpressions,
      delivered_impressions: 0,
      impressions: 0,
      clicks: 0,
    };

    const { data, error } = await userClient
      .from('ad_campaigns')
      .insert(newCampFields)
      .select('*')
      .single();

    if (error) return apiFailure(error.message, 500);
    await invalidateCache('active_ad_campaigns');
    return apiSuccessSecure(data, 201);
  } catch (err: any) {
    return apiFailure(err?.message || 'Failed to create ad campaign', 500);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { userClient, user, isAdmin } = await getAuthContext();
    if (!user) {
      return apiFailure('Unauthorized', 401);
    }

    const body = await request.json();
    const { id, status, addBudget, ...otherUpdates } = body;
    if (!id) return apiFailure('Missing campaign id', 400);

    let supabase: any = userClient;
    if (isAdmin) {
      try {
        supabase = createAdminSupabaseClient();
      } catch {
        supabase = userClient;
      }
    }

    const { data: current } = await supabase.from('ad_campaigns').select('*').eq('id', id).maybeSingle();
    if (!current) return apiFailure('Campaign not found', 404);
    if (!isAdmin && current.user_id !== user.id) {
      return apiFailure('Forbidden', 403);
    }

    if (addBudget && typeof addBudget === 'number' && addBudget > 0) {
      const nextTotal = Number(current.total_budget || 0) + addBudget;
      const extraImpressions = Math.floor((addBudget / (Number(current.cpm_rate) || 10)) * 1000);
      const nextTarget = Number(current.target_impressions || 0) + extraImpressions;
      const { data, error } = await supabase
        .from('ad_campaigns')
        .update({
          total_budget: nextTotal,
          target_impressions: nextTarget,
          status: 'active',
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error) return apiFailure(error.message, 500);
      await invalidateCache('active_ad_campaigns');
      return apiSuccessSecure(data);
    }

    const payload: Record<string, any> = pickAllowedFields(otherUpdates);
    if (status) payload.status = status;

    const { data, error } = await supabase
      .from('ad_campaigns')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) return apiFailure(error.message, 500);
    await invalidateCache('active_ad_campaigns');
    return apiSuccessSecure(data);
  } catch (err: any) {
    return apiFailure(err?.message || 'Failed to update ad campaign', 500);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userClient, user, isAdmin } = await getAuthContext();
    if (!user) {
      return apiFailure('Unauthorized', 401);
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return apiFailure('Missing campaign id', 400);

    let supabase: any = userClient;
    if (isAdmin) {
      try {
        supabase = createAdminSupabaseClient();
      } catch {
        supabase = userClient;
      }
    }

    const { data: current } = await supabase.from('ad_campaigns').select('user_id').eq('id', id).maybeSingle();
    if (!current) return apiFailure('Campaign not found', 404);
    if (!isAdmin && current.user_id !== user.id) {
      return apiFailure('Forbidden', 403);
    }

    const { error } = await supabase.from('ad_campaigns').delete().eq('id', id);
    if (error) return apiFailure(error.message, 500);

    await invalidateCache('active_ad_campaigns');
    return apiSuccessSecure({ success: true, id });
  } catch (err: any) {
    return apiFailure(err?.message || 'Failed to delete ad campaign', 500);
  }
}
