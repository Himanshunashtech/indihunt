import { NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { apiSuccessSecure, apiFailure } from '@/lib/api/response';

export const dynamic = 'force-dynamic';

const ADMIN_USER_COLS =
  'id, username, full_name, avatar_url, headline, role, is_maker, is_verified, is_deactivated, karma_points, streak_count, created_at';

async function requireAdmin(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) {
    return { error: apiFailure('Unauthorized', 401), user: null };
  }
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'admin') {
    return { error: apiFailure('Forbidden - Admin access required', 403), user: null };
  }
  return { error: null, user };
}

export async function GET(_request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { error: authError } = await requireAdmin(supabase);
    if (authError) return authError;

    const { data, error } = await supabase
      .from('profiles')
      .select(ADMIN_USER_COLS)
      .order('created_at', { ascending: false });

    if (error) return apiFailure(error.message, 500);
    return apiSuccessSecure(data || []);
  } catch (err: any) {
    console.error('[GET /t/admin/users Error]:', err);
    return apiFailure(err?.message || 'Failed to fetch admin users', 500);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { error: authError } = await requireAdmin(supabase);
    if (authError) return authError;

    const body = await request.json();
    const { userId, role } = body;

    if (!userId || !role) {
      return apiFailure('Missing userId or role', 400);
    }

    const allowedRoles = ['user', 'maker', 'moderator', 'admin'];
    if (!allowedRoles.includes(role)) {
      return apiFailure('Invalid role', 400);
    }

    const { error } = await supabase.from('profiles').update({ role }).eq('id', userId);
    if (error) return apiFailure(error.message, 500);

    return apiSuccessSecure({ success: true, userId, role });
  } catch (err: any) {
    return apiFailure(err?.message || 'Failed to update user role', 500);
  }
}
