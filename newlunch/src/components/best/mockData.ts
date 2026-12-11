export interface LeaderboardProduct {
  id: string
  rank: number
  name: string
  tagline: string
  categories: string[]
  commentCount: number
  upvotes: number
  isUpvoted?: boolean
  iconGradient?: string
  iconType: 'rill' | 'openbot' | 'spira' | 'fastrouter' | 'custom'
  iconUrl?: string
}

export const BEST_PRODUCTS_DATA: LeaderboardProduct[] = [
  {
    id: 'rill-browser',
    rank: 1,
    name: 'Rill Browser',
    tagline: 'The browser where Claude Code and Codex work beside you',
    categories: ['Developer Tools', 'Artificial Intelligence'],
    commentCount: 67,
    upvotes: 406,
    isUpvoted: false,
    iconGradient: 'from-teal-500 via-teal-700 to-slate-800',
    iconType: 'rill',
  },
  {
    id: 'openbot',
    rank: 2,
    name: 'OpenBot',
    tagline: 'Grok Bot alternative: free, local, open-source, multiplayer',
    categories: ['Productivity', 'Open Source', 'Artificial Intelligence'],
    commentCount: 49,
    upvotes: 335,
    isUpvoted: false,
    iconGradient: 'from-purple-400 to-indigo-600',
    iconType: 'openbot',
  },
  {
    id: 'spira-maxima',
    rank: 3,
    name: 'Spira Maxima',
    tagline: 'Video model that turns script into viral social media videos',
    categories: ['Social Media', 'Marketing', 'Artificial Intelligence'],
    commentCount: 68,
    upvotes: 436,
    isUpvoted: true,
    iconGradient: 'from-orange-500 via-rose-500 to-amber-300',
    iconType: 'spira'
  },
  {
    id: 'fastrouter-ai',
    rank: 4,
    name: 'FastRouter.ai',
    tagline: 'Route requests to the right LLM for cost, latency & quality',
    categories: ['API', 'Developer Tools', 'Artificial Intelligence'],
    commentCount: 62,
    upvotes: 358,
    isUpvoted: false,
    iconGradient: 'from-blue-600/20 to-blue-500/30',
    iconType: 'fastrouter'
  }
]

export const ARCHIVE_MONTHS = [
  { name: 'October', active: true },
  { name: 'September', active: false },
  { name: 'August', active: false },
  { name: 'July', active: false },
  { name: 'June', active: false },
  { name: 'May', active: false },
  { name: 'April', active: false },
  { name: 'March', active: false },
  { name: 'February', active: false },
  { name: 'January', active: false },
]

export const ARCHIVE_YEARS = ['2025', '2024', '2023']
