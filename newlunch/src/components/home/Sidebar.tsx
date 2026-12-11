import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { 
  Home, 
  Award, 
  Flame 
} from 'lucide-react'
import { productsService } from '@/services/supabase/products.service'
import { streaksService } from '@/services/supabase/streaks.service'
import { cn } from '@/lib/utils'

interface SidebarProps {
  selectedCategory?: string | null
  onSelectCategory?: (cat: string | null) => void
  isProductPage?: boolean
  isSubmitPage?: boolean
  className?: string
  readiness?: {
    score?: number
    storyDone?: boolean
    mediaDone?: boolean
    socialsDone?: boolean
    commentDone?: boolean
  }
  onCloseMobile?: () => void
}

const DEFAULT_CATEGORIES = [
  { name: 'AI', count: 48 },
  { name: 'Developer Tools', count: 32 },
  { name: 'SaaS', count: 64 },
  { name: 'Productivity', count: 41 },
  { name: 'Design', count: 25 },
  { name: 'Marketing', count: 19 },
  { name: 'Analytics', count: 15 },
]

export const Sidebar: React.FC<SidebarProps> = ({ 
  selectedCategory = null, 
  onSelectCategory = () => {},
  isProductPage: _isProductPage = false,
  className = '',
  onCloseMobile
}) => {
  const location = useLocation()
  const isHome = location.pathname === '/'
  const isBestProductsPage = location.pathname.startsWith('/best') || location.pathname.startsWith('/leaderboard')
  const isStreaksPage = location.pathname.startsWith('/streaks') || location.pathname.startsWith('/streak-leaderboard') || location.pathname.startsWith('/makers-leaderboard')

  // Live IndiHunt top products & top makers
  const [topProducts, setTopProducts] = useState<any[]>([])
  const [topHunters, setTopHunters] = useState<any[]>([])

  useEffect(() => {
    let mounted = true
    async function loadSidebarData() {
      try {
        const [prods, streakRes] = await Promise.all([
          productsService.getTopProducts(5),
          streaksService.getStreakLeaderboard(1, 5),
        ])
        if (mounted) {
          if (prods && prods.length > 0) setTopProducts(prods)
          if (streakRes?.data && streakRes.data.length > 0) setTopHunters(streakRes.data)
        }
      } catch (e) {
        console.warn('Failed to load sidebar data from IndiHunt:', e)
      }
    }
    loadSidebarData()
    return () => {
      mounted = false
    }
  }, [])

  const handleNavClick = (callback?: () => void) => {
    callback?.()
    onCloseMobile?.()
  }

  return (
    <aside className={cn("lg:col-span-3 space-y-6 p-6 border-r border-zinc-800 bg-[#26292e]", className)}>
      {/* Sidebar Navigation */}
      <nav aria-label="Sidebar Navigation" className="space-y-1 pb-6 border-b border-zinc-800/80">
        <ul className="space-y-1 text-sm font-medium">
          <li>
            <Link
              to="/"
              onClick={() => handleNavClick(() => onSelectCategory(null))}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl transition text-left cursor-pointer ${
                isHome 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-zinc-300 hover:text-blue-400 hover:bg-zinc-800/80'
              }`}
            >
              <Home className="w-5 h-5 flex-shrink-0" />
              <span className="font-medium">Home</span>
            </Link>
          </li>
          <li>
            <Link
              to="/best-products"
              onClick={() => handleNavClick()}
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl transition cursor-pointer ${
                isBestProductsPage
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-zinc-300 hover:text-blue-400 hover:bg-zinc-800/80'
              }`}
            >
              <Award className={`w-5 h-5 flex-shrink-0 ${isBestProductsPage ? 'text-white' : 'text-zinc-400'}`} />
              <span className="font-medium">Best Products</span>
            </Link>
          </li>
          <li>
            <Link
              to="/streaks"
              onClick={() => handleNavClick()}
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl transition cursor-pointer ${
                isStreaksPage
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-zinc-300 hover:text-orange-400 hover:bg-zinc-800/80'
              }`}
            >
              <Flame className={`w-5 h-5 flex-shrink-0 ${isStreaksPage ? 'text-white' : 'text-[#ff6154]'}`} />
              <span className="font-medium">Streaks 🔥</span>
            </Link>
          </li>
        </ul>
      </nav>

      {/* Top Products Section (Real IndiHunt data) */}
      <section id="best-products" aria-label="Top Products" className="pt-6 border-t border-zinc-800/80 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white tracking-wide">Top Products</h2>
              <Link
                to="/best-products"
                onClick={() => handleNavClick()}
                className="text-xs font-medium text-orange-400 hover:text-orange-300 transition cursor-pointer"
              >
                Show all &gt;
              </Link>
            </div>
            <div className="space-y-2.5">
              {topProducts.map((p, idx) => (
                <Link
                  key={p.id}
                  to={`/product/${p.slug || p.id}`}
                  onClick={() => handleNavClick()}
                  className="flex items-center justify-between p-2 rounded-xl hover:bg-zinc-800/60 transition group cursor-pointer"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="relative flex-shrink-0">
                      {p.logo_url ? (
                        <img
                          src={p.logo_url}
                          alt={p.name}
                          className="w-9 h-9 rounded-xl object-cover border border-zinc-700/80"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center font-bold text-white text-sm shadow-sm">
                          {p.name.charAt(0)}
                        </div>
                      )}
                      <span className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded-full bg-zinc-700 text-[10px] font-bold text-white flex items-center justify-center border border-zinc-800">
                        {idx + 1}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-zinc-100 group-hover:text-orange-400 transition-colors truncate">
                        {p.name}
                      </h3>
                      <p className="text-[11px] text-zinc-400 truncate">{p.tagline}</p>
                    </div>
                  </div>
                  <span className="text-xs text-orange-400 font-mono font-medium pl-2">▲ {p.upvotes_count || 0}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Top Hunters / Makers Section (Real IndiHunt data) */}
          <section id="top-hunters" aria-label="Top Hunters" className="pt-6 border-t border-zinc-800/80 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white tracking-wide">Top Makers & Hunters</h2>
              <Link
                to="/streaks"
                onClick={() => handleNavClick()}
                className="text-xs font-medium text-orange-400 hover:text-orange-300 transition cursor-pointer"
              >
                Show all &gt;
              </Link>
            </div>
            <div className="space-y-3">
              {topHunters.map((h, idx) => (
                <Link
                  key={h.id}
                  to={`/profile/${h.username}`}
                  onClick={() => handleNavClick()}
                  className="flex items-center justify-between p-2 rounded-xl hover:bg-zinc-800/60 transition group cursor-pointer"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="relative flex-shrink-0">
                      {h.avatar_url ? (
                        <img
                          src={h.avatar_url}
                          alt={h.full_name || h.username}
                          className="w-9 h-9 rounded-full object-cover border border-zinc-700"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-white text-xs shadow-sm">
                          {(h.full_name || h.username || 'M').charAt(0)}
                        </div>
                      )}
                      <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-orange-500 text-[9px] font-bold text-white flex items-center justify-center border border-zinc-800">
                        {idx + 1}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-zinc-100 group-hover:text-orange-400 transition-colors truncate">
                        {h.full_name || h.username}
                      </h3>
                      <p className="text-[11px] text-zinc-400 truncate">@{h.username}</p>
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-zinc-400">
                    <p className="font-semibold text-orange-400">🔥 {h.streak_count || 0}d</p>
                    <p className="text-zinc-500">{h.karma_points || 0} pts</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Top Categories */}
          <section aria-label="Top Categories" className="pt-6 border-t border-zinc-800/80 space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-zinc-300 tracking-wider uppercase">TOP CATEGORIES</h2>
                <button
                  onClick={() => handleNavClick(() => onSelectCategory(null))}
                  className="text-xs font-medium text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
                >
                  Reset
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DEFAULT_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory === cat.name
                  return (
                    <button
                      key={cat.name}
                      onClick={() => handleNavClick(() => onSelectCategory(isSelected ? null : cat.name))}
                      className={`inline-block text-xs px-2.5 py-1 rounded-full cursor-pointer transition ${
                        isSelected
                          ? 'bg-orange-600 text-white font-medium shadow-sm'
                          : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      {cat.name}
                    </button>
                  )
                })}
              </div>
            </div>
          </section>
    </aside>
  )
}
