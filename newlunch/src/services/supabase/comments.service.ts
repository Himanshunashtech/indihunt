// Modular Supabase Comments Service for IndiHunt

import { supabase, isSupabaseConfigured } from '@/lib/supabase'

export interface CommentCreateInput {
  productId: string
  content: string
  parentId?: string | null
  isMakerComment?: boolean
}

export const commentsService = {
  /**
   * Fetch threaded comments for a product from IndiHunt comments table
   */
  async getComments(productId: string, page = 1, pageSize = 50) {
    if (!isSupabaseConfigured()) return { data: [], count: 0, page, hasMore: false }

    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    try {
      const { data, count, error } = await supabase
        .from('comments')
        .select(`
          *,
          author:user_id(id, username, full_name, avatar_url, headline, streak_count, karma_points)
        `, { count: 'exact' })
        .eq('product_id', productId)
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) {
        console.warn('Error fetching comments with author relation:', error)
        // Fallback without relation if needed
        const { data: rawData, count: rawCount } = await supabase
          .from('comments')
          .select('*', { count: 'exact' })
          .eq('product_id', productId)
          .order('created_at', { ascending: false })
          .range(from, to)

        return {
          data: (rawData || []).map((c: any) => ({
            ...c,
            content: c.body || c.content,
          })),
          count: rawCount || 0,
          page,
          hasMore: rawCount ? to < rawCount - 1 : false,
        }
      }

      return {
        data: (data || []).map((c: any) => ({
          ...c,
          content: c.body || c.content,
        })),
        count: count || 0,
        page,
        hasMore: count ? to < count - 1 : false,
      }
    } catch (e: any) {
      console.error('getComments error:', e)
      return { data: [], count: 0, page, hasMore: false }
    }
  },

  /**
   * Read-only mode: comment creation is disabled
   */
  async createComment(_input: CommentCreateInput, _userId: string): Promise<any> {
    throw new Error('Read-only mode: write operations are disabled.')
  },
}
