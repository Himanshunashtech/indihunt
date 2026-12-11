import { NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { apiSuccessSecure, apiFailure, PUBLIC_CACHE_HEADERS } from '@/lib/api/response';
import { invalidateCachePattern } from '@/lib/redis';
import { checkContentViolation } from '@/lib/moderation';

export const dynamic = 'force-dynamic';

async function getSupabaseClient() {
  try {
    return createAdminSupabaseClient();
  } catch {
    return await createServerSupabaseClient();
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await getSupabaseClient();

    let comments: any[] = [];
    const res = await supabase
      .from('story_comments')
      .select('*, user:profiles(id, username, full_name, avatar_url, headline, karma_points, is_maker)')
      .eq('story_id', id)
      .order('created_at', { ascending: true })
      .limit(200);

    if (res.data && res.data.length > 0) {
      comments = res.data;
    } else if (res.error) {
      // Fallback simple query
      const fallback = await supabase
        .from('story_comments')
        .select('*')
        .eq('story_id', id)
        .order('created_at', { ascending: true })
        .limit(200);

      if (fallback.data && fallback.data.length > 0) {
        comments = fallback.data;
        const uids = Array.from(new Set(comments.map((c: any) => c.user_id).filter(Boolean)));
        if (uids.length > 0) {
          const { data: profs } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url, headline, karma_points, is_maker')
            .in('id', uids);

          if (profs && profs.length > 0) {
            const pMap = new Map(profs.map((p: any) => [p.id, p]));
            comments = comments.map((c: any) => ({
              ...c,
              user: pMap.get(c.user_id) || null
            }));
          }
        }
      }
    }

    return apiSuccessSecure(comments, 200, PUBLIC_CACHE_HEADERS);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to fetch story comments', 500);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userClient = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await userClient.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized: please sign in to comment', 401);
    }

    const body = await request.json();
    const { body: commentBody, parentId } = body;
    const userId = user.id;

    if (!commentBody) {
      return apiFailure('Missing comment body', 400);
    }

    const violation = checkContentViolation(commentBody);
    if (violation.hasViolation) {
      return apiFailure(violation.message || 'Content violation detected', 400);
    }

    const supabase = await getSupabaseClient();
    const { data: newComment, error } = await supabase
      .from('story_comments')
      .insert({
        story_id: id,
        user_id: userId,
        body: commentBody,
        parent_id: parentId || null,
      })
      .select('*')
      .single();

    if (error) {
      console.error('[POST story comment] Error:', error);
      return apiFailure(error.message, 500);
    }

    let userProfile = null;
    try {
      const { data: prof } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url, headline, karma_points, is_maker')
        .eq('id', userId)
        .maybeSingle();
      userProfile = prof;
    } catch {}

    const result = {
      ...newComment,
      user: userProfile || {
        id: userId,
        username: 'maker',
        full_name: 'Maker',
        avatar_url: `https://avatar.vercel.sh/${userId}`
      }
    };

    await invalidateCachePattern('stories_');
    return apiSuccessSecure(result, 201);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to post story comment', 500);
  }
}
