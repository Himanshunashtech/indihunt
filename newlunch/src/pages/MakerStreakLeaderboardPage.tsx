import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Header } from '@/components/home/Header'
import { Sidebar } from '@/components/home/Sidebar'
import { ChevronDown } from 'lucide-react'
import { Footer } from '@/components/home/Footer'
import { streaksService } from '@/services/supabase/streaks.service'
import { useSeo } from '@/hooks/useSeo'

export interface MakerStreakUser {
  id: string
  rank: number
  name: string
  handle: string
  avatar: string
  tagline: string
  streakDays: number
  longestStreak: number
  totalUpvotes: number
  productsLaunched: number
  latestProduct: {
    name: string
    tagline: string
    id: string
    iconInitial: string
    iconGradient: string
    iconUrl?: string
  }
  badges: string[]
  tier: 'legendary' | 'momentum' | 'weekly'
  location: string
}

export const INITIAL_STREAK_MAKERS: MakerStreakUser[] = [
  {
    id: 's-1',
    rank: 1,
    name: 'Elena Rostova',
    handle: 'elena_ship',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80',
    tagline: 'Building localized agentic dev tools & terminal utilities',
    streakDays: 184,
    longestStreak: 184,
    totalUpvotes: 8920,
    productsLaunched: 14,
    latestProduct: {
      name: 'AgentForge',
      tagline: 'Declarative YAML orchestrator for local LLMs',
      id: 'agent-forge',
      iconInitial: 'A',
      iconGradient: 'from-amber-400 to-orange-500'
    },
    badges: ['100+ Day Club 🏆', 'Grandmaster Maker', '#1 Day Award x3'],
    tier: 'legendary',
    location: 'Berlin, Germany'
  },
  {
    id: 's-2',
    rank: 2,
    name: 'William Gao',
    handle: 'williamgaoharvard',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
    tagline: 'Founder @ Rill Browser | AI-native Chromium workspaces',
    streakDays: 42,
    longestStreak: 65,
    totalUpvotes: 1248,
    productsLaunched: 3,
    latestProduct: {
      name: 'Rill Browser',
      tagline: 'The AI-native browser where Claude Code works beside you',
      id: 'rill-browser',
      iconInitial: 'R',
      iconGradient: 'from-cyan-400 to-teal-500'
    },
    badges: ['#1 of the Day 🚀', 'Top 5% Global', 'Speed Hunter'],
    tier: 'legendary',
    location: 'San Francisco, CA'
  },
  {
    id: 's-3',
    rank: 3,
    name: 'Mateo Rossi',
    handle: 'mateorossi',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
    tagline: 'Shipping micro-SaaS every week. Rust & WebAssembly fanatic.',
    streakDays: 38,
    longestStreak: 45,
    totalUpvotes: 3410,
    productsLaunched: 6,
    latestProduct: {
      name: 'WasmSpeed',
      tagline: 'Zero-overhead client-side image compression CLI',
      id: 'wasm-speed',
      iconInitial: 'W',
      iconGradient: 'from-purple-500 to-indigo-600'
    },
    badges: ['Micro-SaaS King', 'Fast Track Pro'],
    tier: 'legendary',
    location: 'Milan, Italy'
  }
]

export type StreakFilter = 'all' | 'legendary' | 'momentum' | 'weekly'
export type StreakSort = 'streak' | 'upvotes' | 'products'

export const MakerStreakLeaderboardPage: React.FC = () => {
  useSeo({
    title: 'Maker Streaks & Top Hunters Leaderboard',
    description:
      'Discover consistent indie makers, builders, and top hunters shipping products daily on IndiHunt.',
    path: '/top-hunters',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Maker Streaks & Top Hunters | IndiHunt',
      url: 'https://new.indihunt.in/top-hunters',
      description: 'Leaderboard of indie makers and hunters shipping consistently on IndiHunt.',
    },
  })
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [activeTier, setActiveTier] = useState<StreakFilter>('all')
  const [sortBy, setSortBy] = useState<StreakSort>('streak')

  // Real Database Makers
  const [makersList, setMakersList] = useState<MakerStreakUser[]>(INITIAL_STREAK_MAKERS)
  const [isLoading, setIsLoading] = useState(true)

  // Load real makers from Supabase database
  const loadLeaderboard = useCallback(async () => {
    setIsLoading(true)
    try {
      const streakRes = await streaksService.getStreakLeaderboard(1, 50)
      if (streakRes?.data && streakRes.data.length > 0) {
        const mapped: MakerStreakUser[] = streakRes.data.map((m: any, idx: number) => {
          const streak = m.streak_count || m.streak_days || 1
          const tier: 'legendary' | 'momentum' | 'weekly' =
            streak >= 30 ? 'legendary' : streak >= 7 ? 'momentum' : 'weekly'

          return {
            id: m.id,
            rank: idx + 1,
            name: m.full_name || m.username || 'Maker',
            handle: m.username || 'maker',
            avatar:
              m.avatar_url ||
              `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                m.full_name || m.username || 'M'
              )}`,
            tagline: m.headline || m.bio || 'Building and shipping on IndiHunt',
            streakDays: streak,
            longestStreak: streak,
            totalUpvotes: m.karma_points || m.total_upvotes || 0,
            productsLaunched: m.latestProduct ? 1 : 0,
            latestProduct: {
              id: m.latestProduct?.id || 'product',
              name: m.latestProduct?.name || 'IndiHunt Project',
              tagline: m.latestProduct?.tagline || 'Launched on IndiHunt',
              iconInitial: (m.latestProduct?.name || 'P').charAt(0).toUpperCase(),
              iconGradient: 'from-orange-500 to-amber-500',
              iconUrl: m.latestProduct?.logo_url,
            },
            badges:
              Array.isArray(m.badges) && m.badges.length > 0
                ? m.badges
                : [`${streak}d Streak 🔥`],
            tier,
            location: m.location || 'India',
          }
        })
        setMakersList(mapped)
      }
    } catch (err) {
      console.warn('Failed to load streak leaderboard from DB:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadLeaderboard()
  }, [loadLeaderboard])

  // Filter and sort makers
  const filteredMakers = useMemo(() => {
    let list = [...makersList]

    // Tier filter
    if (activeTier !== 'all') {
      list = list.filter((m) => m.tier === activeTier)
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.handle.toLowerCase().includes(q) ||
          m.tagline.toLowerCase().includes(q) ||
          m.location.toLowerCase().includes(q) ||
          m.latestProduct.name.toLowerCase().includes(q)
      )
    }

    // Sorting
    switch (sortBy) {
      case 'upvotes':
        return list.sort((a, b) => b.totalUpvotes - a.totalUpvotes)
      case 'products':
        return list.sort((a, b) => b.productsLaunched - a.productsLaunched)
      case 'streak':
      default:
        return list.sort((a, b) => b.streakDays - a.streakDays)
    }
  }, [makersList, activeTier, searchQuery, sortBy])

  return (
    <div className="min-h-screen flex flex-col bg-[#121212] text-zinc-100 font-sans selection:bg-[#ff6154]/25 selection:text-[#ff6154]">
      {/* Shared Header */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      {/* Main Container Layout with Sidebar */}
      <div className="w-full mx-auto flex-1 flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-screen bg-[#26292e] pr-0 lg:pr-2 pb-2">
          {/* Left Sidebar */}
          <Sidebar
            className="hidden lg:block lg:col-span-3"
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />

          {/* Main Streak Leaderboard Studio Content */}
          <main
            className="col-span-12 lg:col-span-9 space-y-8 p-4 sm:p-6 lg:p-10 bg-[#141518] border border-[rgb(55,59,67)] rounded-2xl sm:rounded-3xl lg:rounded-[40px] m-3 sm:m-5 lg:mx-6 lg:my-5 shadow-2xl overflow-hidden flex flex-col justify-between"
            style={{
              boxShadow:
                'rgba(0, 0, 0, 0.8) 0px 20px 40px -15px, rgba(255, 255, 255, 0.08) 0px 1px 2px inset, rgba(0, 0, 0, 0.5) 0px 0px 24px inset',
            }}
          >
            <div className="space-y-8">
              {/* PAGE HEADER */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#23262f]">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                    <span>Maker Streaks</span>
                    <span className="text-lg">🔥</span>
                  </h1>
                  <p className="text-xs text-slate-400">
                    Discover makers building and shipping consistently every day.
                  </p>
                </div>
              </div>

              {/* FILTERING, SEARCH & SORT BAR */}
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pt-2">
                {/* Tier Filter Tabs */}
                <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#1b1c20] border border-zinc-800 shadow-inner overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setActiveTier('all')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${activeTier === 'all'
                      ? 'bg-[#ff6154] text-white shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-[#252830]'
                      }`}
                  >
                    🔥 All Streaks ({makersList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTier('legendary')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${activeTier === 'legendary'
                      ? 'bg-[#ff6154] text-white shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-[#252830]'
                      }`}
                  >
                    ⚡ Legendary (30+ Days)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTier('momentum')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${activeTier === 'momentum'
                      ? 'bg-[#ff6154] text-white shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-[#252830]'
                      }`}
                  >
                    🚀 Momentum (14-29 Days)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTier('weekly')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${activeTier === 'weekly'
                      ? 'bg-[#ff6154] text-white shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-[#252830]'
                      }`}
                  >
                    🌱 Sprouting (7-13 Days)
                  </button>
                </div>

                {/* Sort By Dropdown Select */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-slate-400 font-medium">Sort:</span>
                  <div className="relative">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as StreakSort)}
                      className="appearance-none bg-[#1b1c20] hover:bg-[#22252c] text-xs font-semibold text-white px-3 py-2 pr-8 rounded-xl border border-zinc-800 focus:outline-none focus:border-[#ff6154] transition cursor-pointer shadow-sm"
                    >
                      <option value="streak" className="bg-[#191a1f] text-white">
                        Streak Days 🔥
                      </option>
                      <option value="upvotes" className="bg-[#191a1f] text-white">
                        Upvotes ▲
                      </option>
                      <option value="products" className="bg-[#191a1f] text-white">
                        Launches 🚀
                      </option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Loading Skeleton */}
              {isLoading && (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="bg-[#191a1f] border border-[#282b34] rounded-2xl p-4 sm:p-5 animate-pulse flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-8 h-8 rounded-xl bg-zinc-800" />
                        <div className="w-12 h-12 rounded-2xl bg-zinc-800" />
                        <div className="space-y-2 flex-1">
                          <div className="h-4 bg-zinc-800 rounded w-1/4" />
                          <div className="h-3 bg-zinc-800/60 rounded w-1/2" />
                        </div>
                      </div>
                      <div className="w-24 h-10 bg-zinc-800 rounded-xl" />
                    </div>
                  ))}
                </div>
              )}

              {/* LEADERBOARD LIST TABLE OF STREAK MAKERS */}
              {!isLoading && (
                <div className="space-y-3">
                  {filteredMakers.map((maker) => {
                    return (
                      <article
                        key={maker.id}
                        className="bg-[#191a1f] hover:bg-[#1e2027] border border-[#282b34] hover:border-[#383c48] rounded-2xl p-4 sm:p-5 transition-all duration-200 flex flex-col md:flex-row md:items-center justify-between gap-4 group shadow-sm"
                      >
                        {/* Left: Rank & Avatar & Details */}
                        <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                          {/* Rank Badge */}
                          <div className="w-7 text-center font-black text-sm sm:text-base font-mono shrink-0">
                            {maker.rank === 1 ? (
                              <span className="text-amber-400">👑 1</span>
                            ) : maker.rank === 2 ? (
                              <span className="text-slate-300">🥈 2</span>
                            ) : maker.rank === 3 ? (
                              <span className="text-amber-600">🥉 3</span>
                            ) : (
                              <span className="text-slate-500">#{maker.rank}</span>
                            )}
                          </div>

                          {/* Avatar */}
                          <div className="relative shrink-0">
                            {maker.avatar ? (
                              <img
                                src={maker.avatar}
                                alt={maker.name}
                                className="w-12 h-12 rounded-2xl object-cover border border-zinc-700 shadow-md group-hover:scale-105 transition-transform"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#ff6154] to-orange-600 flex items-center justify-center text-white font-bold text-base shadow-md">
                                {maker.name?.charAt(0)?.toUpperCase() || 'M'}
                              </div>
                            )}
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#ff6154] text-white flex items-center justify-center text-[9px] font-bold border border-zinc-900">
                              ★
                            </div>
                          </div>

                          {/* Info & Badges */}
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`/profile/${maker.handle}`}
                                className="text-sm sm:text-base font-bold text-white hover:text-[#ff6154] transition-colors truncate"
                              >
                                {maker.name}
                              </Link>
                              <span className="text-xs text-slate-400 font-mono">@{maker.handle}</span>
                              <span className="text-[10px] text-slate-500 hidden sm:inline">• {maker.location}</span>
                            </div>

                            <p className="text-xs text-slate-400 truncate max-w-xl">
                              {maker.tagline}
                            </p>

                            {/* Latest Product Launched Pill */}
                            {maker.latestProduct && (
                              <div className="flex items-center gap-2 pt-0.5">
                                <span className="text-[10px] text-slate-500 font-semibold uppercase">Latest Build:</span>
                                <Link
                                  to={maker.latestProduct.id !== 'in-progress' ? `/product/${maker.latestProduct.id}` : `/profile/${maker.handle}`}
                                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#141518] hover:bg-[#20222a] border border-zinc-800 text-[11px] text-slate-300 hover:text-white transition-colors"
                                >
                                  {maker.latestProduct.iconUrl ? (
                                    <img src={maker.latestProduct.iconUrl} alt="" className="w-3.5 h-3.5 rounded object-cover" />
                                  ) : (
                                    <span className={`w-3.5 h-3.5 rounded bg-gradient-to-br ${maker.latestProduct.iconGradient} flex items-center justify-center text-[8px] font-bold text-white`}>
                                      {maker.latestProduct.iconInitial}
                                    </span>
                                  )}
                                  <span className="font-semibold">{maker.latestProduct.name}</span>
                                </Link>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: Streak Flame Counter & Actions */}
                        <div className="flex items-center justify-between md:justify-end gap-4 sm:gap-6 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-zinc-800/60">
                          {/* Streak Pill */}
                          <div className="flex items-center gap-2 bg-[#141518] px-3.5 py-2 rounded-xl border border-zinc-800">
                            <span className="text-base animate-pulse">🔥</span>
                            <div>
                              <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                                Streak
                              </div>
                              <div className="text-sm font-extrabold text-white font-mono">
                                {maker.streakDays} Days
                              </div>
                            </div>
                          </div>

                          {/* Telemetry Stats */}
                          <div className="text-right hidden sm:block">
                            <div className="text-xs font-bold text-white font-mono">
                              ▲ {maker.totalUpvotes}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {maker.productsLaunched} {maker.productsLaunched === 1 ? 'launch' : 'launches'}
                            </div>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Shared Footer */}
      <Footer />
    </div>
  )
}
