import { useState, useMemo, useEffect, useCallback } from 'react'
import { Header } from '@/components/home/Header'
import { Sidebar } from '@/components/home/Sidebar'
import { ProductSection } from '@/components/home/ProductSection'
import { Footer } from '@/components/home/Footer'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { setLiveProducts } from '@/features/products/productsSlice'
import type { ProductItem } from '@/components/home/types'
import { productsService, mapIndiHuntToProductItem } from '@/services/supabase/products.service'
import { Loader2 } from 'lucide-react'
import { useSeo } from '@/hooks/useSeo'

export const HomePage = () => {
  useSeo({
    title: 'IndiHunt — Discover & Launch the Best New Products',
    description:
      'Discover new AI tools, SaaS, developer tools and indie products. Launch your product on IndiHunt, reach early adopters, collect feedback and grow your community.',
    path: '/',
  })
  const dispatch = useAppDispatch()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [isFetchingData, setIsFetchingData] = useState(true)

  // Products from Redux store (includes live user launched products & IndiHunt Supabase data)
  const todayProducts = useAppSelector((state) => state.products.todayProducts)
  const yesterdayProducts = useAppSelector((state) => state.products.yesterdayProducts)
  const lastWeekProducts = useAppSelector((state) => state.products.lastWeekProducts)
  const lastMonthProducts = useAppSelector((state) => state.products.lastMonthProducts)

  // Fetch real data from IndiHunt Supabase
  const loadIndiHuntProducts = useCallback(async () => {
    try {
      setIsFetchingData(true)
      const rawProducts = await productsService.getAllActiveProducts(300)

      if (!rawProducts || rawProducts.length === 0) {
        setIsFetchingData(false)
        return
      }

      // Group live (non-scheduled) products by timestamp in Indian Standard Time (IST)
      const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000
      const nowMs = Date.now()
      const istNow = new Date(nowMs + IST_OFFSET_MS)
      const istDateStr = istNow.toISOString().split('T')[0]
      const startOfToday = new Date(`${istDateStr}T00:00:00.000Z`).getTime() - IST_OFFSET_MS
      const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000
      const oneWeekAgo = startOfToday - 7 * 24 * 60 * 60 * 1000

      const liveProducts = rawProducts.filter((p) => {
        if (p.scheduled_for) {
          return new Date(p.scheduled_for).getTime() <= nowMs
        }
        return p.status !== 'scheduled'
      })

      const todayList: any[] = []
      const yesterdayList: any[] = []
      const lastWeekList: any[] = []
      const lastMonthList: any[] = []

      liveProducts.forEach((p) => {
        const launchTime = p.scheduled_for
          ? new Date(p.scheduled_for).getTime()
          : new Date(p.created_at).getTime()

        if (launchTime >= startOfToday) {
          todayList.push(p)
        } else if (launchTime >= startOfYesterday) {
          yesterdayList.push(p)
        } else if (launchTime >= oneWeekAgo) {
          lastWeekList.push(p)
        } else {
          lastMonthList.push(p)
        }
      })

      // Sort by upvotes count
      const sortByUpvotes = (arr: any[]) => [...arr].sort((a, b) => (b.upvotes_count || 0) - (a.upvotes_count || 0))

      const mappedToday = sortByUpvotes(todayList).map((p, i) =>
        mapIndiHuntToProductItem(p, i, false)
      )
      const mappedYesterday = sortByUpvotes(yesterdayList).map((p, i) =>
        mapIndiHuntToProductItem(p, i, false)
      )
      const mappedLastWeek = sortByUpvotes(lastWeekList).map((p, i) =>
        mapIndiHuntToProductItem(p, i, false)
      )
      const mappedLastMonth = sortByUpvotes(lastMonthList).map((p, i) =>
        mapIndiHuntToProductItem(p, i, false)
      )

      dispatch(
        setLiveProducts({
          today: mappedToday,
          yesterday: mappedYesterday,
          lastWeek: mappedLastWeek,
          lastMonth: mappedLastMonth,
        })
      )
    } catch (err) {
      console.error('Failed to load products from IndiHunt:', err)
    } finally {
      setIsFetchingData(false)
    }
  }, [dispatch])

  useEffect(() => {
    loadIndiHuntProducts()
  }, [loadIndiHuntProducts])

  // Read-only mode: no upvote mutations or login prompts
  const handleToggleUpvote = () => {}

  // Filter products by search and category
  const filterList = (list: ProductItem[]) => {
    return list.filter((p) => {
      const matchesSearch =
        !searchQuery ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.topics.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))

      const matchesCategory =
        !selectedCategory ||
        p.topics.some((t) => t.toLowerCase().includes(selectedCategory.toLowerCase()))

      return matchesSearch && matchesCategory
    })
  }

  const filteredToday = useMemo(() => filterList(todayProducts), [todayProducts, searchQuery, selectedCategory])
  const filteredYesterday = useMemo(() => filterList(yesterdayProducts), [yesterdayProducts, searchQuery, selectedCategory])
  const filteredLastWeek = useMemo(() => filterList(lastWeekProducts), [lastWeekProducts, searchQuery, selectedCategory])
  const filteredLastMonth = useMemo(() => filterList(lastMonthProducts), [lastMonthProducts, searchQuery, selectedCategory])

  const todayFormattedDate = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }, [])

  return (
    <div className="min-h-screen font-sans selection:bg-rose-500 selection:text-white bg-[#121212] text-zinc-100">
      {/* Top Header Banner */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      {/* Main Container Layout */}
      <div className="w-full mx-auto flex-1 flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-screen bg-[#26292e] pr-0 lg:pr-2 pb-2">
          {/* Desktop Left Sidebar (Accessed via Hamburger Drawer on Mobile) */}
          <Sidebar
            className="hidden lg:block lg:col-span-3"
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />

          {/* Main Content Area */}
          <main
            className="col-span-12 lg:col-span-9 space-y-12 p-4 sm:p-6 lg:p-10 bg-[#141518] border border-[rgb(55,59,67)] rounded-2xl sm:rounded-3xl lg:rounded-[40px] m-3 sm:m-5 lg:mx-6 lg:my-5 shadow-2xl overflow-hidden"
            style={{
              boxShadow:
                'rgba(0, 0, 0, 0.8) 0px 20px 40px -15px, rgba(255, 255, 255, 0.08) 0px 1px 2px inset, rgba(0, 0, 0, 0.5) 0px 0px 24px inset',
            }}
          >
            {/* Active Filter Notice if set */}
            {(selectedCategory || searchQuery) && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-orange-500/10 border border-orange-500/30 text-xs text-orange-400">
                <span>
                  Filtering by:{' '}
                  {selectedCategory && <strong className="text-orange-300">Category: {selectedCategory} </strong>}
                  {searchQuery && <strong className="text-orange-300">Query: "{searchQuery}"</strong>}
                </span>
                <button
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

            {isFetchingData && todayProducts.length === 0 ? (
              <div className="py-24 flex flex-col items-center justify-center space-y-3">
                <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
                <p className="text-sm text-zinc-400">Loading IndiHunt products...</p>
              </div>
            ) : (
              <>
                {/* SECTION 1: Top Products Launching Today (max 10) */}
                <ProductSection
                  title="Top Products Launching Today"
                  dateSubtitle={todayFormattedDate}
                  products={filteredToday.slice(0, 10)}
                  onToggleUpvote={handleToggleUpvote}
                  viewAllText="See all of today's products"
                  viewAllTo="/best-products?period=daily"
                />

                {/* SECTION 2: Yesterday's Top Products (max 10) */}
                {filteredYesterday.length > 0 && (
                  <ProductSection
                    title="Yesterday's Top Products"
                    products={filteredYesterday.slice(0, 10)}
                    onToggleUpvote={handleToggleUpvote}
                    viewAllText="See all of yesterday's top products"
                    viewAllTo="/best-products?period=daily"
                    hideHeaderLabels
                  />
                )}

                {/* SECTION 3: Last Week's Top Products (max 10) */}
                {filteredLastWeek.length > 0 && (
                  <ProductSection
                    title="Last Week's Top Products"
                    products={filteredLastWeek.slice(0, 10)}
                    onToggleUpvote={handleToggleUpvote}
                    viewAllText="See all of last week's top products"
                    viewAllTo="/best-products?period=weekly"
                    hideHeaderLabels
                  />
                )}

                {/* SECTION 4: Last Month's Top Products (max 10) */}
                {filteredLastMonth.length > 0 && (
                  <ProductSection
                    title="Last Month's Top Products"
                    products={filteredLastMonth.slice(0, 10)}
                    onToggleUpvote={handleToggleUpvote}
                    viewAllText="See all of last month's top products"
                    viewAllTo="/best-products?period=monthly"
                    hideHeaderLabels
                  />
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  )
}
