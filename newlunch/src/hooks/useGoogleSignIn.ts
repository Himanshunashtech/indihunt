import { useState, useCallback, useEffect } from 'react'
import { authService } from '@/services/supabase/auth.service'
import { GOOGLE_CLIENT_ID } from '@/lib/supabase'
import { toast } from 'sonner'

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: any) => void
          renderButton: (parent: HTMLElement, options: any) => void
          prompt: (notification?: (notification: any) => void) => void
          cancel: () => void
        }
      }
    }
  }
}

interface UseGoogleSignInOptions {
  onSuccess?: () => void
  onError?: (err: Error) => void
}

export function useGoogleSignIn(options?: UseGoogleSignInOptions) {
  const [loading, setLoading] = useState(false)
  const [isGisReady, setIsGisReady] = useState(false)

  // Initialize Google Identity Services
  useEffect(() => {
    let checkInterval: ReturnType<typeof setInterval> | null = null

    const initGis = () => {
      if (typeof window !== 'undefined' && window.google?.accounts?.id) {
        try {
          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: async (response: { credential: string }) => {
              if (!response?.credential) return
              setLoading(true)
              try {
                const { error } = await authService.signInWithGoogleIdToken(response.credential)
                if (error) throw error
                toast.success('Successfully signed in with Google! 🚀')
                options?.onSuccess?.()
              } catch (err: any) {
                console.error('Google ID Token authentication error:', err)
                toast.error(err.message || 'Google sign-in failed. Please try again.')
                options?.onError?.(err)
              } finally {
                setLoading(false)
              }
            },
            auto_select: false,
            cancel_on_tap_outside: true,
          })
          setIsGisReady(true)
          if (checkInterval) clearInterval(checkInterval)
        } catch (e) {
          console.warn('Google Identity Services init warning:', e)
        }
      }
    }

    initGis()
    if (!window.google?.accounts?.id) {
      checkInterval = setInterval(() => {
        if (window.google?.accounts?.id) {
          initGis()
        }
      }, 300)
    }

    return () => {
      if (checkInterval) clearInterval(checkInterval)
    }
  }, [options])

  // Primary Google Sign In Handler
  const signInWithGoogle = useCallback(async () => {
    setLoading(true)
    try {
      // Direct OAuth redirect via Supabase with Google provider
      const { error } = await authService.signInWithGoogle()
      if (error) throw error
    } catch (err: any) {
      console.error('Google sign-in error:', err)
      toast.error(err.message || 'Failed to initialize Google Sign-In')
      options?.onError?.(err)
      setLoading(false)
    }
  }, [options])

  // Helper to render official Google button in container
  const renderGoogleButton = useCallback((element: HTMLElement | null) => {
    if (!element || typeof window === 'undefined' || !window.google?.accounts?.id) return

    try {
      element.innerHTML = ''
      window.google.accounts.id.renderButton(element, {
        type: 'standard',
        shape: 'pill',
        theme: 'filled_black',
        text: 'continue_with',
        size: 'large',
        logo_alignment: 'left',
        width: 320,
      })
    } catch (e) {
      console.warn('Failed to render native Google button:', e)
    }
  }, [])

  return {
    signInWithGoogle,
    renderGoogleButton,
    loading,
    isGisReady,
  }
}
