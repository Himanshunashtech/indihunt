// Modular Supabase Auth Service

import { supabase, isSupabaseConfigured } from '@/lib/supabase'

export const authService = {
  async signUp(email: string, password: string, fullName: string) {
    if (!isSupabaseConfigured()) {
      return { user: { id: 'mock-user-id', email, user_metadata: { full_name: fullName } }, session: null, error: null }
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    })
    return { user: data.user, session: data.session, error }
  },

  async signInWithPassword(email: string, password: string) {
    if (!isSupabaseConfigured()) {
      return { user: { id: 'mock-user-id', email }, session: null, error: null }
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    return { user: data.user, session: data.session, error }
  },

  async signInWithGoogle() {
    if (!isSupabaseConfigured()) {
      return { error: null }
    }
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    })
    return { data, error }
  },

  async signInWithGoogleIdToken(idToken: string) {
    if (!isSupabaseConfigured()) {
      return {
        user: {
          id: 'mock-google-user',
          email: 'maker@gmail.com',
          user_metadata: { full_name: 'Google Maker', avatar_url: '' },
        },
        session: null,
        error: null,
      }
    }
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    })
    return { user: data.user, session: data.session, error }
  },

  async signInWithOAuth(provider: 'google' | 'github') {
    if (!isSupabaseConfigured()) {
      return { error: null }
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    })
    return { error }
  },

  async signOut() {
    if (!isSupabaseConfigured()) return { error: null }
    const { error } = await supabase.auth.signOut()
    return { error }
  },

  async getSession() {
    if (!isSupabaseConfigured()) return { session: null, user: null }
    const { data } = await supabase.auth.getSession()
    return { session: data.session, user: data.session?.user || null }
  },

  onAuthStateChange(callback: (user: any) => void) {
    if (!isSupabaseConfigured()) {
      return { unsubscribe: () => {} }
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(session?.user || null)
    })
    return subscription
  },
}

