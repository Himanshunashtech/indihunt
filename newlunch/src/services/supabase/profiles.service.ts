// Modular Supabase Profiles Service for IndiHunt

import { supabase, isSupabaseConfigured } from '@/lib/supabase'

export interface ProfileOnboardingInput {
  username: string
  fullName: string
  headline?: string
  bio?: string
  avatarUrl?: string
  websiteUrl?: string
  githubUrl?: string
  twitterUrl?: string
  linkedinUrl?: string
  location?: string
  role?: 'maker' | 'hunter'
  agreePrivacyPolicy?: boolean
  isAgeConfirmed?: boolean
}

export const profilesService = {
  /**
   * Read-only mode: onboarding mutations are disabled
   */
  async completeOnboarding(_input: ProfileOnboardingInput): Promise<any> {
    throw new Error('Read-only mode: write operations are disabled.')
  },

  /**
   * Read-only mode: profile updates are disabled
   */
  async updateProfile(_userId: string, _updates: Record<string, any>): Promise<any> {
    throw new Error('Read-only mode: write operations are disabled.')
  },

  /**
   * Fetch profile by username
   */
  async getProfileByUsername(username: string) {
    if (!isSupabaseConfigured()) return null

    const clean = username.replace(/^@/, '').toLowerCase().trim()
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('username', clean)
      .maybeSingle()

    if (error) throw new Error(error.message)
    return data
  },

  /**
   * Fetch current user's profile
   */
  async getCurrentUserProfile() {
    if (!isSupabaseConfigured()) return null

    const { data: sessionData } = await supabase.auth.getSession()
    const sessionUser = sessionData.session?.user
    const userId = sessionUser?.id
    if (!userId) return null

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error || !data) {
      return {
        id: userId,
        full_name: sessionUser?.user_metadata?.full_name || sessionUser?.user_metadata?.name || '',
        avatar_url: sessionUser?.user_metadata?.avatar_url || sessionUser?.user_metadata?.picture || '',
        username: null,
        onboarding_completed: false,
        is_onboarded: false,
        streak_count: 0,
        karma_points: 0,
      } as any
    }

    return {
      ...data,
      is_onboarded: data.onboarding_completed || Boolean(data.username),
      streak_days: data.streak_count || 0,
    }
  },

  /**
   * Fetch comprehensive maker telemetry & metrics from IndiHunt tables:
   * (profiles, products, upvotes, comments)
   */
  async getMakerTelemetry(userIdOrUsername?: string) {
    if (!isSupabaseConfigured() || !userIdOrUsername) {
      return null
    }

    try {
      let profile: any = null
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userIdOrUsername)

      if (isUUID) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userIdOrUsername)
          .maybeSingle()
        profile = data
      } else {
        const clean = userIdOrUsername.replace(/^@/, '').trim()
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .ilike('username', clean)
          .maybeSingle()
        profile = data
      }

      if (!profile) return null

      const userId = profile.id

      // 1. Fetch Maker's launched products
      const { data: products } = await supabase
        .from('products')
        .select('*')
        .eq('maker_id', userId)
        .or('is_deleted.is.null,is_deleted.eq.false')
        .order('created_at', { ascending: false })

      const launchedProducts = products || []

      // 2. Fetch User's upvoted products
      const { data: upvoteRecords } = await supabase
        .from('upvotes')
        .select('product_id')
        .eq('user_id', userId)

      let upvotedProducts: any[] = []
      if (upvoteRecords && upvoteRecords.length > 0) {
        const upvotedIds = upvoteRecords.map((u) => u.product_id)
        const { data: upvotedList } = await supabase
          .from('products')
          .select('*')
          .in('id', upvotedIds.slice(0, 30))
        upvotedProducts = upvotedList || []
      }

      // 3. Fetch comment count & follower/following counts
      const [commentsRes, followersRes, followingRes] = await Promise.all([
        supabase
          .from('comments')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId),
        (supabase as any)
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('following_id', userId),
        (supabase as any)
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('follower_id', userId),
      ])

      // 4. Aggregate totals
      const totalUpvotesEarned = launchedProducts.reduce((sum, p) => sum + (p.upvotes_count || 0), 0)
      const totalCommentsReceived = launchedProducts.reduce((sum, p) => sum + (p.comments_count || 0), 0)
      const totalViews = launchedProducts.reduce((sum, p) => sum + (p.views_count || 0), 0)

      return {
        profile: {
          ...profile,
          is_onboarded: profile.onboarding_completed || Boolean(profile.username),
          streak_days: profile.streak_count || 0,
        },
        products: launchedProducts,
        upvotedProducts,
        stats: {
          launchedCount: launchedProducts.length,
          upvotedCount: upvoteRecords?.length || 0,
          commentsWrittenCount: commentsRes.count || 0,
          followersCount: followersRes.count || 0,
          followingCount: followingRes.count || 0,
          totalUpvotesEarned,
          totalCommentsReceived,
          totalViews,
          streakDays: profile.streak_count || 0,
          karmaPoints: profile.karma_points || 0,
          longestStreak: profile.streak_count || 0,
        },
      }
    } catch (e) {
      console.error('Failed to get maker telemetry:', e)
      return null
    }
  },
}
