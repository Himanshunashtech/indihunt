import { NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getCachedData, setCachedData, invalidateCache } from '@/lib/redis';
import { apiSuccessSecure, apiFailure, isValidUUID } from '@/lib/api/response';

export const dynamic = 'force-dynamic';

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
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '50', 10) || 50, 1), 100);

    if (!isValidUUID(userId)) {
      const countOnly = searchParams.get('count_only') === 'true' || searchParams.get('unread_count') === 'true';
      if (countOnly) {
        return apiSuccessSecure({ count: 0 });
      }
      return apiSuccessSecure([]);
    }

    const countOnly = searchParams.get('count_only') === 'true' || searchParams.get('unread_count') === 'true';

    if (countOnly) {
      const cacheKey = `notif_count:${userId}`;
      const cachedCount = await getCachedData<{ count: number }>(cacheKey);
      if (cachedCount) {
        return apiSuccessSecure(cachedCount);
      }

      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('read', false);

      if (error) {
        return apiFailure(error.message, 500);
      }
      const result = { count: count || 0 };
      await setCachedData(cacheKey, result, 30);
      return apiSuccessSecure(result);
    }

    let notifs: any[] = [];

    // Attempt select with joined actor profile
    const { data, error } = await supabase
      .from('notifications')
      .select('id, user_id, type, actor_id, entity_type, entity_id, data, read, created_at, actor:profiles!actor_id(id, username, full_name, avatar_url)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      // Fallback without explicit relation name if join syntax differs
      const fallbackQuery = await supabase
        .from('notifications')
        .select('id, user_id, type, actor_id, entity_type, entity_id, data, read, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (fallbackQuery.error) {
        console.warn('[GET /t/notifications] DB query warning:', fallbackQuery.error.message);
        return apiSuccessSecure([]);
      }
      notifs = fallbackQuery.data || [];
    } else {
      notifs = data || [];
    }

    return apiSuccessSecure(notifs);
  } catch (error: any) {
    console.error('[GET /t/notifications] Error:', error);
    return apiFailure(error?.message || 'Failed to fetch notifications', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const body = await request.json();
    const { userId, user_id, actorId, actor_id, title, message, type, link, entity_type, entityType, entity_id, entityId, data } = body;
    const requestedUserId = userId || user_id;
    if (requestedUserId && requestedUserId !== user.id) {
      return apiFailure('Forbidden', 403);
    }
    const targetUserId = user.id;

    const notificationData = {
      title,
      message: message || '',
      link: link || null,
      ...(typeof data === 'object' && data !== null ? data : {})
    };

    const { data: newNotif, error } = await supabase
      .from('notifications')
      .insert({
        user_id: targetUserId,
        actor_id: actorId || actor_id || user.id,
        type: type || 'system',
        entity_type: entity_type || entityType || null,
        entity_id: entity_id || entityId || null,
        data: notificationData,
        read: false,
      })
      .select('*')
      .single();

    if (error) {
      return apiFailure(error.message, 500);
    }

    await Promise.allSettled([
      invalidateCache(`notif_count:${targetUserId}`),
      invalidateCache(`bootstrap:${targetUserId}`),
    ]);

    return apiSuccessSecure(newNotif, 201);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to create notification', 500);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const body = await request.json();
    const { notificationId, id, userId, user_id, markAll } = body;

    const notifId = notificationId || id;
    const requestedUserId = userId || user_id;
    if (requestedUserId && requestedUserId !== user.id) {
      return apiFailure('Forbidden', 403);
    }
    const targetUserId = user.id;

    if (markAll) {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', targetUserId);

      if (error) return apiFailure(error.message, 500);

      await Promise.allSettled([
        invalidateCache(`notif_count:${targetUserId}`),
        invalidateCache(`bootstrap:${targetUserId}`),
      ]);
      return apiSuccessSecure({ success: true, allRead: true });
    }

    if (notifId) {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notifId)
        .eq('user_id', targetUserId);

      if (error) return apiFailure(error.message, 500);

      await Promise.allSettled([
        invalidateCache(`notif_count:${targetUserId}`),
        invalidateCache(`bootstrap:${targetUserId}`),
      ]);
      return apiSuccessSecure({ success: true, id: notifId, read: true });
    }

    return apiFailure('Missing notificationId or markAll', 400);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to update notification', 500);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const { searchParams } = new URL(request.url);
    const notificationId = searchParams.get('id') || searchParams.get('notificationId');
    const requestedUserId = searchParams.get('userId') || searchParams.get('user_id');
    if (requestedUserId && requestedUserId !== user.id) {
      return apiFailure('Forbidden', 403);
    }
    const userId = user.id;
    const clearAll = searchParams.get('clearAll') === 'true';

    if (clearAll) {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', userId);

      if (error) return apiFailure(error.message, 500);

      await Promise.allSettled([
        invalidateCache(`notif_count:${userId}`),
        invalidateCache(`bootstrap:${userId}`),
      ]);
      return apiSuccessSecure({ cleared: true });
    }

    if (notificationId) {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId)
        .eq('user_id', userId);

      if (error) return apiFailure(error.message, 500);

      await Promise.allSettled([
        invalidateCache(`notif_count:${userId}`),
        invalidateCache(`bootstrap:${userId}`),
      ]);
      return apiSuccessSecure({ deleted: true, id: notificationId });
    }

    return apiFailure('Missing notificationId or clearAll', 400);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to delete notification', 500);
  }
}
