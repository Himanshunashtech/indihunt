// Modular Supabase Votes Service for IndiHunt (Direct Upvotes Table & Real-time Counts)

import { supabase, isSupabaseConfigured } from '@/lib/supabase'

export interface VoteResult {
  productId: string
  newUpvotes: number
  userVoted: number // 1 for upvoted, 0 for removed/neutral
}

export const votesService = {
  /**
   * Read-only mode: vote mutations are disabled
   */
  async castVote(_productId: string, _explicitUserIdOrVoteType?: string | number): Promise<VoteResult> {
    throw new Error('Read-only mode: write operations are disabled.')
  },

  /**
   * Fetches user's current votes for given product IDs
   */
  async getUserVotes(productIds: string[]): Promise<Record<string, number>> {
    if (!isSupabaseConfigured() || productIds.length === 0) return {}

    const { data: sessionData } = await supabase.auth.getSession()
    const userId = sessionData.session?.user?.id
    if (!userId) return {}

    const { data, error } = await supabase
      .from('upvotes')
      .select('product_id')
      .eq('user_id', userId)
      .in('product_id', productIds)

    if (error || !data) return {}

    const voteMap: Record<string, number> = {}
    data.forEach((v) => {
      voteMap[v.product_id] = 1
    })
    return voteMap
  },

  /**
   * Get all product IDs upvoted by a user
   */
  async getAllUserUpvotedProductIds(userId: string): Promise<string[]> {
    if (!isSupabaseConfigured() || !userId) return []

    const { data, error } = await supabase
      .from('upvotes')
      .select('product_id')
      .eq('user_id', userId)

    if (error || !data) return []
    return data.map((item) => item.product_id)
  },
}
