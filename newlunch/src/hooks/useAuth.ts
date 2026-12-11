// Custom Hook: useAuth with session tracking, profile checks, and onboarding detection

import { useState, useEffect, useCallback } from 'react'
import { authService } from '@/services/supabase/auth.service'
import { profilesService } from '@/services/supabase/profiles.service'
import { toast } from 'sonner'

export function useAuth() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [isOnboardingRequired, setIsOnboardingRequired] = useState(false)

  const checkProfile = useCallback(async (authUser: any) => {
    if (!authUser) {
      setProfile(null)
      setIsOnboardingRequired(false)
      return
    }

    try {
      const userProfile = await profilesService.getCurrentUserProfile()
      setProfile(userProfile)
      if (!userProfile || !userProfile.is_onboarded || !userProfile.username) {
        setIsOnboardingRequired(true)
      } else {
        setIsOnboardingRequired(false)
      }
    } catch {
      setIsOnboardingRequired(false)
    }
  }, [])

  useEffect(() => {
    let mounted = true

    async function initAuth() {
      try {
        const { user: authUser } = await authService.getSession()
        if (mounted) {
          setUser(authUser)
          await checkProfile(authUser)
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initAuth()

    const subscription = authService.onAuthStateChange(async (authUser) => {
      if (mounted) {
        setUser(authUser)
        await checkProfile(authUser)
        setLoading(false)
        if (authUser && typeof window !== 'undefined' && (window.location.search.includes('code=') || window.location.hash.includes('access_token='))) {
          window.history.replaceState({}, document.title, window.location.pathname)
        }
      }
    })


    return () => {
      mounted = false
      subscription?.unsubscribe?.()
    }
  }, [checkProfile])

  const signOut = async () => {
    await authService.signOut()
    setUser(null)
    setProfile(null)
    setIsOnboardingRequired(false)
    toast.success('Logged out successfully')
  }

  return {
    user,
    profile,
    loading,
    isOnboardingRequired,
    setIsOnboardingRequired,
    signOut,
    refreshProfile: () => checkProfile(user),
  }
}
