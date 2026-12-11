// Custom Hook: useVotes with Optimistic Mutations and Realtime broadcast

import { useState, useCallback, useEffect } from 'react'
import { votesService } from '@/services/supabase/votes.service'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { toast } from 'sonner'

export function useVotes(initialProductIds: string[] = []) {
  const [userVotes, setUserVotes] = useState<Record<string, number>>({})
  const [scoreDeltas, setScoreDeltas] = useState<Record<string, number>>({})
  const [isVoting, setIsVoting] = useState<Record<string, boolean>>({})

  // Load existing votes
  useEffect(() => {
    if (initialProductIds.length > 0) {
      votesService.getUserVotes(initialProductIds).then((votes) => {
        setUserVotes((prev) => ({ ...prev, ...votes }))
      })
    }
  }, [JSON.stringify(initialProductIds)])

  // Realtime subscription for live product upvote counter sync
  useEffect(() => {
    if (!isSupabaseConfigured()) return

    const channel = supabase
      .channel('public:products:votes')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'products' },
        (payload: any) => {
          if (payload.new?.id && payload.new?.upvotes_count !== undefined) {
            setScoreDeltas((prev) => ({
              ...prev,
              [payload.new.id]: 0, // Reset delta to align with authoritative server value
            }))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const castVote = useCallback(
    async (productId: string, voteType: 1 | -1 = 1, _currentScore?: number) => {
      const prevVote = userVotes[productId] || 0
      const newVote = prevVote === voteType ? 0 : voteType
      const delta = newVote - prevVote

      // 1. Optimistic UI update
      setUserVotes((prev) => ({ ...prev, [productId]: newVote }))
      setScoreDeltas((prev) => ({ ...prev, [productId]: (prev[productId] || 0) + delta }))
      setIsVoting((prev) => ({ ...prev, [productId]: true }))

      try {
        const result = await votesService.castVote(productId, voteType)
        setUserVotes((prev) => ({ ...prev, [productId]: result.userVoted }))
        if (result.userVoted === 1) {
          toast.success('▲ Upvoted! Maker received karma.')
        } else if (result.userVoted === 0) {
          toast.info('Vote removed')
        }
      } catch (err: any) {
        // Rollback optimistic update on error
        setUserVotes((prev) => ({ ...prev, [productId]: prevVote }))
        setScoreDeltas((prev) => ({ ...prev, [productId]: (prev[productId] || 0) - delta }))
        toast.error(err.message || 'Failed to register vote. Please sign in.')
      } finally {
        setIsVoting((prev) => ({ ...prev, [productId]: false }))
      }
    },
    [userVotes]
  )

  const getVoteStatus = (productId: string, baseScore: number) => {
    const userVoted = userVotes[productId] || 0
    const delta = scoreDeltas[productId] || 0
    return {
      userVoted,
      displayScore: Math.max(0, baseScore + delta),
      isPending: !!isVoting[productId],
    }
  }

  return {
    castVote,
    getVoteStatus,
    userVotes,
  }
}
