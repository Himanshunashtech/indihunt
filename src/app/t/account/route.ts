import { NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { apiSuccessSecure, apiFailure } from '@/lib/api/response';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const body = await request.json();
    const { action, userId } = body;
    const targetUserId = userId || user.id;

    if (targetUserId !== user.id) {
      const { data: callerProfile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();
      if (callerProfile?.role !== 'admin') {
        return apiFailure('Forbidden', 403);
      }
    }

    const now = new Date().toISOString();

    if (action === 'deactivate') {
      const { error } = await supabase.from('profiles').update({
        is_deactivated: true,
        deactivated_at: now,
      }).eq('id', targetUserId);

      if (error) return apiFailure(error.message, 500);
      return apiSuccessSecure({ success: true, deactivated: true });
    }

    if (action === 'delete') {
      try {
        const { error } = await supabase.rpc('anonymize_and_delete_account', { target_user_id: targetUserId });
        if (error) {
          await supabase.from('profiles').update({
            full_name: 'Deleted User',
            username: `deleted_${targetUserId.substring(0, 8)}`,
            bio: null,
            avatar_url: null,
            location: null,
            website: null,
            is_deactivated: true,
            deleted_at: now,
          }).eq('id', targetUserId);
        }
      } catch (e) {
        await supabase.from('profiles').update({
          full_name: 'Deleted User',
          username: `deleted_${targetUserId.substring(0, 8)}`,
          bio: null,
          avatar_url: null,
          location: null,
          website: null,
          is_deactivated: true,
          deleted_at: now,
        }).eq('id', targetUserId);
      }

      return apiSuccessSecure({ success: true, deleted: true });
    }

    return apiFailure('Invalid action', 400);
  } catch (err: any) {
    return apiFailure(err?.message || 'Failed to process account action', 500);
  }
}
