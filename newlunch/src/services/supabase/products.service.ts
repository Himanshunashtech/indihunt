// Modular Supabase Products Service for IndiHunt (Real Live DB Data)

import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import type { ProductItem } from '@/components/home/types'

export interface GetProductsParams {
  page?: number
  pageSize?: number
  categorySlug?: string | null
  searchQuery?: string
  sortBy?: 'trending' | 'newest' | 'upvotes'
  startDate?: string
  endDate?: string
}

export interface IndiHuntProduct {
  id: string
  name: string
  slug: string
  tagline: string
  description: string
  pricing_type: string | null
  website_url: string
  github_url: string | null
  twitter_url: string | null
  linkedin_url: string | null
  logo_url: string
  screenshots: string[]
  tags: string[]
  upvotes_count: number
  comments_count: number
  status: string | null
  scheduled_for: string | null
  views_count: number | null
  is_deleted: boolean | null
  created_at: string
  maker?: {
    id: string
    username: string
    full_name: string
    avatar_url: string | null
    headline: string | null
    streak_count: number
    karma_points: number
    website?: string | null
    location?: string | null
    badges?: string[] | null
  } | null
}

export const mapIndiHuntToProductItem = (
  p: any,
  index: number = 0,
  userUpvoted: boolean = false
): ProductItem => {
  return {
    id: p.id,
    slug: p.slug || undefined,
    rank: index + 1,
    name: p.name,
    tagline: p.tagline || '',
    icon: p.logo_url || {
      type: 'text',
      value: p.name ? p.name.charAt(0).toUpperCase() : 'P',
    },
    topics: Array.isArray(p.tags) && p.tags.length > 0 ? p.tags : ['Tech', 'Indie'],
    commentsCount: p.comments_count || 0,
    upvotesCount: p.upvotes_count || 0,
    isUpvoted: userUpvoted,
    makerQuote: p.maker
      ? {
          avatar: p.maker.avatar_url || '',
          avatarColor: 'bg-zinc-800',
          author: p.maker.full_name || p.maker.username || 'Maker',
          affiliation: p.maker.headline || (p.maker.location ? `Maker in ${p.maker.location}` : 'Indie Maker'),
          comment: p.description
            ? p.description.length > 120
              ? p.description.slice(0, 120) + '...'
              : p.description
            : p.tagline || '',
        }
      : undefined,
  }
}

export const productsService = {
  /**
   * Fetch all active products for homepage date partitioning
   */
  async getAllActiveProducts(limit = 300): Promise<IndiHuntProduct[]> {
    if (!isSupabaseConfigured()) return []

    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          slug,
          tagline,
          description,
          pricing_type,
          website_url,
          github_url,
          twitter_url,
          linkedin_url,
          logo_url,
          screenshots,
          tags,
          upvotes_count,
          comments_count,
          status,
          scheduled_for,
          views_count,
          is_deleted,
          created_at,
          maker:maker_id(id, username, full_name, avatar_url, headline, streak_count, karma_points, website, location, badges)
        `)
        .or('is_deleted.is.null,is_deleted.eq.false')
        .neq('status', 'draft')
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) {
        console.warn('Error with maker join query, retrying plain select:', error)
        const { data: plainData, error: plainError } = await supabase
          .from('products')
          .select('*')
          .or('is_deleted.is.null,is_deleted.eq.false')
          .neq('status', 'draft')
          .order('created_at', { ascending: false })
          .limit(limit)

        if (plainError) throw plainError
        return (plainData || []) as any
      }

      return (data || []) as any
    } catch (err) {
      console.error('Failed to fetch active products from IndiHunt Supabase:', err)
      return []
    }
  },

  /**
   * Server-side paginated products query using `.range(from, to)`
   */
  async getProductsPaged({
    page = 1,
    pageSize = 15,
    categorySlug = null,
    searchQuery = '',
    sortBy = 'trending',
    startDate,
    endDate,
  }: GetProductsParams) {
    if (!isSupabaseConfigured()) return null

    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    let query = supabase
      .from('products')
      .select(`
        *,
        maker:maker_id(id, username, full_name, avatar_url, headline, streak_count, karma_points, website, location, badges)
      `, { count: 'exact' })
      .or('is_deleted.is.null,is_deleted.eq.false')
      .neq('status', 'draft')

    // Search query filter
    if (searchQuery.trim()) {
      query = query.or(`name.ilike.%${searchQuery}%,tagline.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`)
    }

    // Category / Tag filter
    if (categorySlug) {
      query = query.contains('tags', [categorySlug])
    }

    // Time period filter
    if (startDate) {
      query = query.gte('created_at', startDate)
    }
    if (endDate) {
      query = query.lte('created_at', endDate)
    }

    // Sorting
    switch (sortBy) {
      case 'newest':
        query = query.order('created_at', { ascending: false })
        break
      case 'upvotes':
        query = query.order('upvotes_count', { ascending: false })
        break
      case 'trending':
      default:
        query = query.order('upvotes_count', { ascending: false }).order('created_at', { ascending: false })
        break
    }

    const { data, count, error } = await query.range(from, to)
    if (error) throw new Error(error.message)

    const nowMs = Date.now()
    const liveProducts = (data || []).filter((p: any) => {
      if (p.scheduled_for) return new Date(p.scheduled_for).getTime() <= nowMs
      return p.status !== 'scheduled'
    })

    return {
      products: liveProducts,
      totalCount: count || 0,
      page,
      hasMore: count ? to < count - 1 : false,
    }
  },

  /**
   * Get single product by ID or Slug
   */
  async getProductByIdOrSlug(idOrSlug: string): Promise<IndiHuntProduct | null> {
    if (!isSupabaseConfigured() || !idOrSlug) return null

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug)

    let query = supabase
      .from('products')
      .select(`
        *,
        maker:maker_id(id, username, full_name, avatar_url, headline, streak_count, karma_points, website, location, badges)
      `)

    if (isUuid) {
      query = query.eq('id', idOrSlug)
    } else {
      query = query.or(`slug.eq.${idOrSlug},name.ilike.${idOrSlug}`)
    }

    const { data, error } = await query.maybeSingle()

    if (error) {
      console.warn('Error fetching product by ID/Slug:', error)
      return null
    }

    return (data as any) || null
  },

  /**
   * Read-only mode: product creation is disabled
   */
  async createProduct(_input: any, _makerId: string): Promise<any> {
    throw new Error('Read-only mode: write operations are disabled.')
  },

  /**
   * Get all products by maker ID
   */
  async getProductsByMakerId(makerId: string, page = 1, pageSize = 20) {
    if (!isSupabaseConfigured() || !makerId) return { data: [], count: 0, page, hasMore: false }

    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    const { data, count, error } = await supabase
      .from('products')
      .select('*', { count: 'exact' })
      .eq('maker_id', makerId)
      .or('is_deleted.is.null,is_deleted.eq.false')
      .order('created_at', { ascending: false })
      .range(from, to)

    if (error) {
      console.warn('Error fetching products by maker:', error)
      return { data: [], count: 0, page, hasMore: false }
    }

    return {
      data: data || [],
      count: count || 0,
      page,
      hasMore: count ? to < count - 1 : false,
    }
  },

  /**
   * Read-only mode: product updates are disabled
   */
  async updateProduct(_id: string, _updates: Record<string, any>): Promise<any> {
    throw new Error('Read-only mode: write operations are disabled.')
  },

  /**
   * Read-only mode: product deletion is disabled
   */
  async deleteProduct(_id: string): Promise<boolean> {
    throw new Error('Read-only mode: write operations are disabled.')
  },

  /**
   * Get top leaderboard products
   */
  async getTopProducts(limit = 10) {
    if (!isSupabaseConfigured()) return []

    const { data, error } = await supabase
      .from('products')
      .select(`
        id,
        name,
        slug,
        tagline,
        logo_url,
        website_url,
        upvotes_count,
        comments_count,
        tags,
        scheduled_for,
        status,
        created_at
      `)
      .or('is_deleted.is.null,is_deleted.eq.false')
      .neq('status', 'draft')
      .order('upvotes_count', { ascending: false })
      .limit(limit)

    if (error) {
      console.warn('Error fetching top products:', error)
      return []
    }
    const nowMs = Date.now()
    return (data || []).filter((p: any) => {
      if (p.scheduled_for) return new Date(p.scheduled_for).getTime() <= nowMs
      return p.status !== 'scheduled'
    })
  },
}
