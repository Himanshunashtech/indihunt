export interface ProductItem {
  id: string
  slug?: string
  rank: number
  name: string
  tagline: string
  icon: string | { type: 'icon' | 'gradient' | 'text'; value: string; color?: string; text?: string }
  topics: string[]
  commentsCount: number
  upvotesCount: number
  isUpvoted?: boolean
  makerQuote?: {
    avatar: string
    avatarColor: string
    author: string
    affiliation: string
    comment: string
  }
}

export interface HunterItem {
  id: string
  rank: number
  name: string
  handle: string
  initials: string
  color: string
  huntsCount: number
  upvotesCount: number
}
