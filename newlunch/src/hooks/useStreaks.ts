// Custom Hook: useStreaks for Daily Build Check-in & Leaderboard

import { useState } from 'react'
import { streaksService, type StreakLogResult } from '@/services/supabase/streaks.service'
import { toast } from 'sonner'

export function useStreaks(initialStreakDays: number = 42) {
  const [streakDays, setStreakDays] = useState(initialStreakDays)
  const [hasLoggedToday, setHasLoggedToday] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const logDailyShip = async (note: string = ''): Promise<StreakLogResult | null> => {
    if (hasLoggedToday) {
      toast.info('You have already logged your daily build today!')
      return null
    }

    setIsSubmitting(true)
    try {
      const res = await streaksService.logDailyShip(note)
      if (res.status === 'already_logged') {
        setHasLoggedToday(true)
        toast.info(res.message)
      } else {
        setStreakDays(res.streakDays)
        setHasLoggedToday(true)
        toast.success(res.message)
      }
      return res
    } catch (err: any) {
      toast.error(err.message || 'Failed to log daily streak.')
      return null
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    streakDays,
    hasLoggedToday,
    isSubmitting,
    logDailyShip,
  }
}
