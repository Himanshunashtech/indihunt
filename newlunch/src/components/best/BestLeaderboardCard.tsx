import React from 'react'
import { ProductRow } from '@/components/home/ProductRow'
import type { ProductItem } from '@/components/home/types'
import { type LeaderboardProduct } from './mockData'

interface BestLeaderboardCardProps {
  product: LeaderboardProduct
  onToggleUpvote?: (id: string) => void
}

export const leaderboardProductToProductItem = (p: LeaderboardProduct): ProductItem => {
  let icon: ProductItem['icon']
  if (p.iconUrl) {
    icon = p.iconUrl
  } else if (p.iconType === 'openbot') {
    icon = { type: 'text', value: '👀', color: 'bg-purple-900/60 border-purple-600/40 text-white' }
  } else if (p.iconType === 'rill') {
    icon = { type: 'gradient', value: 'from-cyan-400 to-teal-200', color: 'bg-teal-600/30 border-teal-500/30' }
  } else if (p.iconType === 'spira') {
    icon = { type: 'gradient', value: 'from-orange-500 via-rose-500 to-amber-300', color: 'bg-orange-500/20 border-orange-500/30' }
  } else if (p.iconType === 'fastrouter') {
    icon = { type: 'gradient', value: 'from-blue-600 to-cyan-500', color: 'bg-blue-600/20 border-blue-500/30' }
  } else {
    icon = { type: 'gradient', value: p.iconGradient || 'from-orange-500 to-amber-500', color: 'bg-zinc-800 border-zinc-700/80' }
  }

  return {
    id: p.id,
    rank: p.rank,
    name: p.name,
    tagline: p.tagline,
    icon,
    topics: p.categories,
    commentsCount: p.commentCount,
    upvotesCount: p.upvotes,
    isUpvoted: p.isUpvoted,
  }
}

export const BestLeaderboardCard: React.FC<BestLeaderboardCardProps> = ({
  product,
  onToggleUpvote = () => {},
}) => {
  const item = leaderboardProductToProductItem(product)
  return <ProductRow product={item} onToggleUpvote={onToggleUpvote} />
}
