export interface Hunter {
  id: string
  rank: number
  name: string
  handle: string
  avatar?: string
  avatarInitial?: string
  avatarBg?: string
  upvotesCount: number
  commentsCount: number
  huntsCount: number
  bio?: string
}

export const TOP_HUNTERS_DATA: Hunter[] = [
  {
    id: 'himanshu-sharma',
    rank: 1,
    name: 'Himanshu Sharma',
    handle: '@sonu.hs9557',
    avatar: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=100&auto=format&fit=crop&q=80',
    upvotesCount: 509,
    commentsCount: 22,
    huntsCount: 78,
    bio: 'Product Enthusiast & Maker of developer tools'
  },
  {
    id: 'smith-james',
    rank: 2,
    name: 'smith james',
    handle: '@twot8587',
    avatarInitial: 'T',
    avatarBg: 'bg-indigo-600',
    upvotesCount: 188,
    commentsCount: 2,
    huntsCount: 42,
    bio: 'Discovering indie gems and AI workflows'
  },
  {
    id: 'sonu-sharma',
    rank: 3,
    name: 'Sonu Sharma',
    handle: '@aledate6',
    avatarInitial: 'S',
    avatarBg: 'bg-purple-700',
    upvotesCount: 166,
    commentsCount: 0,
    huntsCount: 25,
    bio: 'Tech explorer & community builder'
  },
  {
    id: 'nextlunch-team',
    rank: 4,
    name: 'NextLunch & Team',
    handle: '@nextlunch',
    avatarInitial: 'N',
    avatarBg: 'bg-[#ff6154]',
    upvotesCount: 173,
    commentsCount: 0,
    huntsCount: 19,
    bio: 'Official NextLunch Launch & Curation Team'
  },
  {
    id: 'alex-rivera',
    rank: 5,
    name: 'Alex Rivera',
    handle: '@arivera_tech',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    upvotesCount: 142,
    commentsCount: 15,
    huntsCount: 17,
    bio: 'Fullstack developer & SaaS hunter'
  },
  {
    id: 'sarah-chen',
    rank: 6,
    name: 'Sarah Chen',
    handle: '@sarahchen_ai',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
    upvotesCount: 128,
    commentsCount: 9,
    huntsCount: 14,
    bio: 'AI researcher hunting the future of UX'
  }
]
