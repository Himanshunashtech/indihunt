// IndiHunt Supabase Client Configuration with typed schema and robust fallback

import { createClient } from '@supabase/supabase-js'

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          full_name: string
          headline: string | null
          bio: string | null
          avatar_url: string | null
          website: string | null
          github_url: string | null
          twitter_url: string | null
          linkedin_url: string | null
          streak_count: number
          karma_points: number
          followers_count: number
          location: string | null
          badges: string[] | null
          role: string | null
          is_maker: boolean | null
          last_active_date: string | null
          onboarding_completed: boolean | null
          created_at: string
        }
        Insert: Partial<Database['public']['Tables']['profiles']['Row']> & { id: string }
        Update: Partial<Database['public']['Tables']['profiles']['Row']>
        Relationships: []
      }
      products: {
        Row: {
          id: string
          maker_id: string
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
        }
        Insert: Partial<Database['public']['Tables']['products']['Row']> & {
          maker_id: string
          name: string
          slug: string
          tagline: string
          website_url: string
        }
        Update: Partial<Database['public']['Tables']['products']['Row']>
        Relationships: []
      }
      upvotes: {
        Row: {
          id: string
          user_id: string
          product_id: string
          created_at: string
        }
        Insert: {
          user_id: string
          product_id: string
        }
        Update: Partial<Database['public']['Tables']['upvotes']['Row']>
        Relationships: []
      }
      comments: {
        Row: {
          id: string
          product_id: string
          user_id: string
          parent_id: string | null
          body: string
          upvotes_count: number
          created_at: string
        }
        Insert: {
          product_id: string
          user_id: string
          body: string
          parent_id?: string | null
          upvotes_count?: number
        }
        Update: Partial<Database['public']['Tables']['comments']['Row']>
        Relationships: []
      }
      categories: {
        Row: {
          id: string
          name: string
          slug: string
          icon: string | null
          description: string | null
          created_at: string
        }
        Insert: Partial<Database['public']['Tables']['categories']['Row']> & { name: string; slug: string }
        Update: Partial<Database['public']['Tables']['categories']['Row']>
        Relationships: []
      }
      user_streak_history: {
        Row: {
          id: string
          user_id: string
          visited_date: string
          created_at: string
        }
        Insert: {
          user_id: string
          visited_date: string
        }
        Update: Partial<Database['public']['Tables']['user_streak_history']['Row']>
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      update_user_streak: {
        Args: { p_user_id: string }
        Returns: void
      }
    }
  }
}

import { cookieStorage } from '@/lib/cookieStorage'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://jfrliyluipjnffjrztfv.supabase.co'
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpmcmxpeWx1aXBqbmZmanJ6dGZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI5NTg1NzIsImV4cCI6MjA5ODUzNDU3Mn0.7_-Pyzw4g3iV3qO0_mCTfJmx6trxL5Z-wybyRZCt4lM'

export const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  ''

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: cookieStorage,
    storageKey: 'sb-indihunt-auth-token',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
  realtime: {
    params: {
      eventsPerSecond: 20,
    },
  },
})

export const isSupabaseConfigured = () => {
  return (
    !!import.meta.env.VITE_SUPABASE_URL &&
    !import.meta.env.VITE_SUPABASE_URL.includes('placeholder') &&
    !!import.meta.env.VITE_SUPABASE_ANON_KEY &&
    !import.meta.env.VITE_SUPABASE_ANON_KEY.includes('placeholder')
  )
}
