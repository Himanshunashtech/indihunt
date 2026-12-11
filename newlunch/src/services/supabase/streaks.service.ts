// Modular Supabase Maker Streaks & Points Service for IndiHunt

import { supabase, isSupabaseConfigured } from '@/lib/supabase'

export interface StreakLogResult {
  status: string
  message: string
  streakDays: number
  longestStreak: number
}

export const streaksService = {
  /**
   * Read-only mode: streak mutations are disabled
   */
  async logDailyShip(_note: string = ''): Promise<StreakLogResult> {
    throw new Error('Read-only mode: write operations are disabled.')
  },

  /**
   * Fetch Maker Streak & Karma Leaderboard from IndiHunt profiles table
   */
  async getStreakLeaderboard(page = 1, pageSize = 20) {
    if (!isSupabaseConfigured()) return null

    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    const { data, count, error } = await supabase
      .from('profiles')
      .select('id, username, full_name, avatar_url, headline, bio, streak_count, karma_points, location, badges, website, twitter_url, github_url', { count: 'exact' })
      .order('streak_count', { ascending: false })
      .order('karma_points', { ascending: false })
      .range(from, to)

    if (error) throw new Error(error.message)

    // For the fetched makers, fetch their latest launched product
    const makerIds = (data || []).map((m) => m.id).filter(Boolean)
    let productMap: Record<string, any> = {}

    if (makerIds.length > 0) {
      const { data: products } = await supabase
        .from('products')
        .select('id, name, tagline, logo_url, maker_id, upvotes_count')
        .in('maker_id', makerIds)
        .order('created_at', { ascending: false })

      if (products) {
        products.forEach((p) => {
          if (!productMap[p.maker_id]) {
            productMap[p.maker_id] = p
          }
        })
      }
    }

    const enrichedMakers = (data || []).map((maker) => ({
      ...maker,
      streak_days: maker.streak_count || 0,
      longest_streak: maker.streak_count || 0,
      total_upvotes: maker.karma_points || 0,
      latestProduct: productMap[maker.id] || null,
    }))

    return {
      data: enrichedMakers,
      count: count || 0,
      page,
      hasMore: count ? to < count - 1 : false,
    }
  },
}
