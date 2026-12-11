import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Header } from '@/components/home/Header'
import { Sidebar } from '@/components/home/Sidebar'
import { DateRibbon, MONTHS, getWeeksForMonth } from '@/components/best/DateRibbon'
import { BestLeaderboardCard } from '@/components/best/BestLeaderboardCard'
import { type LeaderboardProduct } from '@/components/best/mockData'
import { Footer } from '@/components/home/Footer'
import { productsService } from '@/services/supabase/products.service'
import { Loader2 } from 'lucide-react'
import { useSeo } from '@/hooks/useSeo'

export type PeriodType = 'daily' | 'weekly' | 'monthly' | 'yearly'

const PAGE_SIZE = 20

export const BestProductsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialPeriod = (searchParams.get('period') as PeriodType) || 'daily'

  useSeo({
    title: 'Best Products Leaderboard — Daily, Weekly & Monthly Top Launches',
    description:
      'Explore the highest-upvoted tech products, AI tools, SaaS apps, and developer tools launched on IndiHunt.',
    path: '/best-products',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Best Products Leaderboard | IndiHunt',
      url: 'https://new.indihunt.in/best-products',
      description: 'Top-voted tech products and indie launches on IndiHunt.',
    },
  })

  const now = new Date()
  const defaultYear = String(now.getFullYear())
  const defaultMonth = MONTHS[now.getMonth()]
  const defaultDay = now.getDate()
  const defaultWeeks = getWeeksForMonth(now.getFullYear(), now.getMonth())
  const defaultWeek =
    defaultWeeks.find((w) => defaultDay >= w.startDay && defaultDay <= w.endDay)?.label ||
    defaultWeeks[0]?.label ||
    ''

  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [productsList, setProductsList] = useState<LeaderboardProduct[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState(defaultDay)
  const [selectedWeek, setSelectedWeek] = useState(defaultWeek)
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth)
  const [selectedYear, setSelectedYear] = useState(defaultYear)
  const [period, setPeriod] = useState<PeriodType>(
    ['daily', 'weekly', 'monthly', 'yearly'].includes(initialPeriod) ? initialPeriod : 'daily'
  )

  // Pagination & Scroll-Load State (20 per API call)
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  const loadMoreRef = useRef<HTMLDivElement | null>(null)

  // Debounce search query so we don't fire an API call on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Sync period if URL search param changes
  useEffect(() => {
    const urlPeriod = searchParams.get('period') as PeriodType | null
    if (urlPeriod && ['daily', 'weekly', 'monthly', 'yearly'].includes(urlPeriod)) {
      setPeriod(urlPeriod)
    }
  }, [searchParams])

  const mapProduct = (p: any, rank: number): LeaderboardProduct => ({
    id: p.slug || p.id,
    rank,
    name: p.name,
    tagline: p.tagline || '',
    categories: Array.isArray(p.tags) && p.tags.length > 0 ? p.tags : ['Tech'],
    upvotes: p.upvotes_count || 0,
    commentCount: p.comments_count || 0,
    isUpvoted: false,
    iconType: 'spira',
    iconUrl: p.logo_url,
  })

  // Compute exact ISO startDate / endDate for the selected period & date
  const { startDate, endDate } = useMemo(() => {
    const yearNum = Number(selectedYear) || new Date().getFullYear()
    const monthIdx = Math.max(0, MONTHS.indexOf(selectedMonth))
    const daysInMonth = new Date(yearNum, monthIdx + 1, 0).getDate()

    if (period === 'yearly') {
      return {
        startDate: new Date(yearNum, 0, 1, 0, 0, 0, 0).toISOString(),
        endDate: new Date(yearNum, 11, 31, 23, 59, 59, 999).toISOString(),
      }
    }

    if (period === 'monthly') {
      return {
        startDate: new Date(yearNum, monthIdx, 1, 0, 0, 0, 0).toISOString(),
        endDate: new Date(yearNum, monthIdx, daysInMonth, 23, 59, 59, 999).toISOString(),
      }
    }

    if (period === 'weekly') {
      const weeks = getWeeksForMonth(yearNum, monthIdx)
      const matched = weeks.find((w) => w.label === selectedWeek) || weeks[0]
      return {
        startDate: new Date(yearNum, monthIdx, matched.startDay, 0, 0, 0, 0).toISOString(),
        endDate: new Date(yearNum, monthIdx, matched.endDay, 23, 59, 59, 999).toISOString(),
      }
    }

    // Default: daily
    const clampedDay = Math.min(Math.max(1, selectedDay), daysInMonth)
    return {
      startDate: new Date(yearNum, monthIdx, clampedDay, 0, 0, 0, 0).toISOString(),
      endDate: new Date(yearNum, monthIdx, clampedDay, 23, 59, 59, 999).toISOString(),
    }
  }, [period, selectedDay, selectedWeek, selectedMonth, selectedYear])

  // Keep selectedDay and selectedWeek valid when month or year changes
  const handleSelectMonth = (month: string) => {
    setSelectedMonth(month)
    const yearNum = Number(selectedYear) || new Date().getFullYear()
    const monthIdx = Math.max(0, MONTHS.indexOf(month))
    const daysInMonth = new Date(yearNum, monthIdx + 1, 0).getDate()
    if (selectedDay > daysInMonth) setSelectedDay(daysInMonth)
    const weeks = getWeeksForMonth(yearNum, monthIdx)
    if (weeks[0]) setSelectedWeek(weeks[0].label)
  }

  const handleSelectYear = (year: string) => {
    setSelectedYear(year)
    const yearNum = Number(year) || new Date().getFullYear()
    const monthIdx = Math.max(0, MONTHS.indexOf(selectedMonth))
    const daysInMonth = new Date(yearNum, monthIdx + 1, 0).getDate()
    if (selectedDay > daysInMonth) setSelectedDay(daysInMonth)
    const weeks = getWeeksForMonth(yearNum, monthIdx)
    if (weeks[0]) setSelectedWeek(weeks[0].label)
  }

  // Fetch page 1 whenever filters, search, sort, or time range change
  const loadFirstPage = useCallback(async () => {
    setIsInitialLoading(true)
    setPage(1)
    try {
      const res = await productsService.getProductsPaged({
        page: 1,
        pageSize: PAGE_SIZE,
        categorySlug: selectedCategory,
        searchQuery: debouncedSearch,
        sortBy: 'upvotes',
        startDate,
        endDate,
      })
      if (res) {
        const mapped = res.products.map((p: any, idx: number) => mapProduct(p, idx + 1))
        setProductsList(mapped)
        setTotalCount(res.totalCount)
        setHasMore(res.hasMore)
      } else {
        setProductsList([])
        setTotalCount(0)
        setHasMore(false)
      }
    } catch (e) {
      console.warn('Failed to load best products:', e)
    } finally {
      setIsInitialLoading(false)
    }
  }, [selectedCategory, debouncedSearch, startDate, endDate])

  useEffect(() => {
    loadFirstPage()
  }, [loadFirstPage])

  // Load next 20 products on scroll
  const loadNextPage = useCallback(async () => {
    if (isInitialLoading || isLoadingMore || !hasMore) return
    const nextPage = page + 1
    setIsLoadingMore(true)
    try {
      const res = await productsService.getProductsPaged({
        page: nextPage,
        pageSize: PAGE_SIZE,
        categorySlug: selectedCategory,
        searchQuery: debouncedSearch,
        sortBy: 'upvotes',
        startDate,
        endDate,
      })
      if (res && res.products.length > 0) {
        setProductsList((prev) => {
          const existingIds = new Set(prev.map((item) => item.id))
          const startRank = prev.length
          const nextItems = res.products
            .map((p: any, idx: number) => mapProduct(p, startRank + idx + 1))
            .filter((item: LeaderboardProduct) => !existingIds.has(item.id))
          return [...prev, ...nextItems]
        })
        setPage(nextPage)
        setTotalCount(res.totalCount)
        setHasMore(res.hasMore)
      } else {
        setHasMore(false)
      }
    } catch (e) {
      console.warn('Failed to load more products:', e)
    } finally {
      setIsLoadingMore(false)
    }
  }, [isInitialLoading, isLoadingMore, hasMore, page, selectedCategory, debouncedSearch, startDate, endDate])

  // IntersectionObserver for automatic scroll loading
  useEffect(() => {
    const el = loadMoreRef.current
    if (!el || !hasMore) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadNextPage()
        }
      },
      { rootMargin: '250px' }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [hasMore, loadNextPage])

  const handlePeriodChange = (nextPeriod: PeriodType) => {
    setPeriod(nextPeriod)
    setSearchParams({ period: nextPeriod })
  }

  // Format header subtitle based on period
  const getPeriodSubtitle = () => {
    switch (period) {
      case 'weekly':
        return `| ${selectedWeek}, ${selectedYear}`
      case 'monthly':
        return `| ${selectedMonth} ${selectedYear}`
      case 'yearly':
        return `| Year ${selectedYear}`
      case 'daily':
      default:
        return `| ${selectedMonth} ${selectedDay}, ${selectedYear}`
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#121212] text-zinc-100 font-sans selection:bg-[#ff6154]/25 selection:text-[#ff6154]">
      {/* Shared Top Navigation Bar */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      {/* Main Container Layout with Homepage Sidebar */}
      <div className="w-full mx-auto flex-1 flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-screen bg-[#26292e] pr-0 lg:pr-2 pb-2">
          {/* Desktop Left Sidebar */}
          <Sidebar
            className="hidden lg:block lg:col-span-3"
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />

          {/* Main Leaderboard Content Area */}
          <main
            className="col-span-12 lg:col-span-9 space-y-8 p-4 sm:p-6 lg:p-10 bg-[#141518] border border-[rgb(55,59,67)] rounded-2xl sm:rounded-3xl lg:rounded-[40px] m-3 sm:m-5 lg:mx-6 lg:my-5 shadow-2xl overflow-hidden flex flex-col justify-between"
            style={{
              boxShadow:
                'rgba(0, 0, 0, 0.8) 0px 20px 40px -15px, rgba(255, 255, 255, 0.08) 0px 1px 2px inset, rgba(0, 0, 0, 0.5) 0px 0px 24px inset',
            }}
          >
            <div>
              {/* Top Section Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#23262f]">
                <div className="flex items-center gap-3.5">
                  <img
                    src="/favicon.ico"
                    alt="IndiHunt"
                    className="w-10 h-10 rounded-xl object-cover shadow-sm shadow-orange-500/30 flex-shrink-0 border border-zinc-700/60"
                  />
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex flex-wrap items-center gap-2">
                      Best of IndiHunt
                      <span className="text-slate-400 font-normal text-xl sm:text-2xl">
                        {getPeriodSubtitle()}
                      </span>
                    </h1>
                    <p className="text-xs text-zinc-500 mt-0.5 font-mono">
                      Showing {productsList.length} of {totalCount} ranked products (20 per load)
                    </p>
                  </div>
                </div>
              </div>

              {/* Active Category / Filter notice */}
              {(selectedCategory || searchQuery) && (
                <div className="mt-4 flex items-center justify-between p-3 rounded-xl bg-orange-500/10 border border-orange-500/30 text-xs text-orange-400">
                  <span>
                    Filtering by:{' '}
                    {selectedCategory && (
                      <strong className="text-orange-300">Category: {selectedCategory} </strong>
                    )}
                    {searchQuery && (
                      <strong className="text-orange-300">Query: &quot;{searchQuery}&quot;</strong>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(null)
                      setSearchQuery('')
                    }}
                    className="font-semibold underline cursor-pointer hover:text-orange-300"
                  >
                    Clear Filters
                  </button>
                </div>
              )}

              {/* Period Tabs (Daily, Weekly, Monthly, Yearly) */}
              <div className="flex items-center gap-6 mt-4 border-b border-[#22242c] text-sm font-semibold">
                {(['daily', 'weekly', 'monthly', 'yearly'] as PeriodType[]).map((tab) => {
                  const isActive = period === tab
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => handlePeriodChange(tab)}
                      className={`pb-3 capitalize transition-all cursor-pointer ${
                        isActive
                          ? 'text-[#ff6154] border-b-2 border-[#ff6154]'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tab}
                    </button>
                  )
                })}
              </div>

              {/* Dynamic Date / Period Ribbon */}
              <DateRibbon
                period={period}
                selectedDay={selectedDay}
                onSelectDay={setSelectedDay}
                selectedWeek={selectedWeek}
                onSelectWeek={setSelectedWeek}
                selectedMonth={selectedMonth}
                onSelectMonth={handleSelectMonth}
                selectedYear={selectedYear}
                onSelectYear={handleSelectYear}
              />

              {/* Leaderboard Products List */}
              <div className="space-y-4">
                <div className="grid grid-cols-12 text-xs font-normal text-zinc-500 border-b border-zinc-800 pb-2 px-2 mt-4">
                  <div className="col-span-7 sm:col-span-6 pl-10">Name</div>
                  <div className="col-span-3 sm:col-span-4 hidden sm:block">Topics</div>
                  <div className="col-span-2 text-right pr-12 hidden md:block">Comments</div>
                  <div className="col-span-5 sm:col-span-2 text-right">Score</div>
                </div>

                {isInitialLoading ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-3">
                    <Loader2 className="w-7 h-7 text-[#ff6154] animate-spin" />
                    <p className="text-xs text-zinc-400">Loading top 20 IndiHunt products...</p>
                  </div>
                ) : productsList.length > 0 ? (
                  <div className="divide-y divide-zinc-800/80">
                    {productsList.map((product) => (
                      <BestLeaderboardCard key={product.id} product={product} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 text-slate-400 space-y-2">
                    <p className="text-lg font-semibold text-white">No products found</p>
                    <p className="text-xs">
                      No launches matched current filter or search. Try a different keyword.
                    </p>
                  </div>
                )}

                {/* Infinite Scroll Sentinel & Load More Fallback */}
                {!isInitialLoading && productsList.length > 0 && (
                  <div ref={loadMoreRef} className="pt-6 pb-2 flex flex-col items-center gap-3">
                    {isLoadingMore ? (
                      <div className="flex items-center gap-2 text-xs text-zinc-400">
                        <Loader2 className="w-4 h-4 text-[#ff6154] animate-spin" />
                        <span>Loading next 20 products...</span>
                      </div>
                    ) : hasMore ? (
                      <button
                        type="button"
                        onClick={loadNextPage}
                        className="px-5 py-2 rounded-full bg-[#1b1c20] hover:bg-[#252830] text-xs font-semibold text-zinc-300 hover:text-white border border-zinc-800 transition cursor-pointer"
                      >
                        Load 20 more
                      </button>
                    ) : (
                      <span className="text-xs text-zinc-500 font-mono">
                        All {totalCount} products loaded
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Status Footer */}
            <div className="mt-10 pt-6 border-t border-[#23262f] flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  Live IndiHunt Leaderboard • 20 items per API call • Scroll to load more
                </span>
              </div>
              <span className="text-xs font-mono text-zinc-500">
                Page {page} • {productsList.length}/{totalCount}
              </span>
            </div>
          </main>
        </div>
      </div>

      {/* Shared Footer */}
      <Footer />
    </div>
  )
}
