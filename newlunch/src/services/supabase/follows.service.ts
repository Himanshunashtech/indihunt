// Modular Supabase Follows Service for IndiHunt (user_follows Table)

import { supabase, isSupabaseConfigured } from '@/lib/supabase'

export const followsService = {
  /**
   * Read-only mode: follow mutations are disabled
   */
  async toggleFollow(_targetUserId: string): Promise<{ success: boolean; isFollowing: boolean; followersCount?: number }> {
    throw new Error('Read-only mode: write operations are disabled.')
  },

  /**
   * Get list of user IDs that the current user is following
   */
  async getFollowingIds(userId: string): Promise<string[]> {
    if (!isSupabaseConfigured() || !userId) return []

    const { data, error } = await (supabase as any)
      .from('user_follows')
      .select('following_id')
      .eq('follower_id', userId)

    if (error) {
      console.warn('Error fetching following IDs from user_follows:', error)
      return []
    }

    return (data || []).map((row: any) => row.following_id)
  },

  /**
   * Get total followers count for a user
   */
  async getFollowersCount(userId: string): Promise<number> {
    if (!isSupabaseConfigured() || !userId) return 0

    const { count, error } = await (supabase as any)
      .from('user_follows')
      .select('id', { count: 'exact', head: true })
      .eq('following_id', userId)

    if (error) return 0
    return count || 0
  },

  /**
   * Check if current user is following a specific maker
   */
  async isFollowing(currentUserId: string, targetUserId: string): Promise<boolean> {
    if (!isSupabaseConfigured() || !currentUserId || !targetUserId) return false

    const { data, error } = await (supabase as any)
      .from('user_follows')
      .select('id')
      .eq('follower_id', currentUserId)
      .eq('following_id', targetUserId)
      .maybeSingle()

    if (error || !data) return false
    return true
  },
}
