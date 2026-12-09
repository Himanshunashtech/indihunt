import { NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { apiSuccessSecure, apiFailure, PUBLIC_CACHE_HEADERS } from '@/lib/api/response';
import { invalidateCachePattern } from '@/lib/redis';
import { DEFAULT_STORIES, getProductSlug } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

async function getSupabaseClient() {
  try {
    return createAdminSupabaseClient();
  } catch {
    return await createServerSupabaseClient();
  }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return apiFailure('Invalid story ID', 400);
    }

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    const supabase = await getSupabaseClient();
    let story: any = null;

    if (isUuid) {
      const { data } = await supabase
        .from('stories')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      story = data;
    }

    if (!story) {
      const decoded = decodeURIComponent(id).toLowerCase().trim();
      const cleanSearch = decoded.replace(/-/g, ' ');
      const { data: dbMatches } = await supabase
        .from('stories')
        .select('*')
        .ilike('title', `%${cleanSearch}%`)
        .limit(10);

      if (dbMatches && dbMatches.length > 0) {
        story = dbMatches.find(
          (s: any) =>
            getProductSlug(s.title).toLowerCase() === decoded ||
            s.title.toLowerCase() === decoded ||
            s.id === id
        ) || dbMatches[0];
      }
    }

    if (story) {
      // Ensure user profile is populated
      if (!story.user && story.user_id) {
        try {
          const { data: prof } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url, headline, karma_points')
            .eq('id', story.user_id)
            .maybeSingle();
          story.user = prof || {
            id: story.user_id,
            username: 'maker',
            full_name: 'Maker',
            avatar_url: `https://avatar.vercel.sh/${story.user_id}`
          };
        } catch {}
      }
    }

    if (!story) {
      const targetSlug = decodeURIComponent(id).toLowerCase().trim();
      const demoFound = DEFAULT_STORIES.find(
        (s) =>
          s.id === id ||
          getProductSlug(s.title).toLowerCase() === targetSlug ||
          s.title.toLowerCase() === targetSlug
      );
      if (demoFound) story = demoFound;
    }

    if (!story) {
      return apiFailure('Story not found', 404);
    }

    return apiSuccessSecure(story, 200, PUBLIC_CACHE_HEADERS);
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to fetch story', 500);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userClient = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await userClient.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const supabase = await getSupabaseClient();
    const { data: existing } = await supabase
      .from('stories')
      .select('user_id')
      .eq('id', id)
      .maybeSingle();

    if (!existing) {
      return apiFailure('Story not found', 404);
    }
    if (existing.user_id !== user.id) {
      return apiFailure('Forbidden', 403);
    }

    const { error } = await supabase.from('stories').delete().eq('id', id).eq('user_id', user.id);
    if (error) {
      return apiFailure(error.message, 500);
    }
    await invalidateCachePattern('stories_');
    return apiSuccessSecure({ success: true, deleted: true });
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to delete story', 500);
  }
}

