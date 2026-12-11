import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, ArrowUp, Flame, Sparkles, Loader2, CornerDownLeft, Hash } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { productsService } from '@/services/supabase/products.service'

interface SearchModalProps {
  isOpen: boolean
  onClose: () => void
  onSelectCategory?: (cat: string | null) => void
}

type SearchTab = 'all' | 'products' | 'makers'

const QUICK_TOPICS = ['AI', 'Developer Tools', 'SaaS', 'Productivity', 'Design', 'Marketing']

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onSelectCategory,
}) => {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement | null>(null)

  const [query, setQuery] = useState('')
  const [activeTab, setActiveTab] = useState<SearchTab>('all')
  const [products, setProducts] = useState<any[]>([])
  const [makers, setMakers] = useState<any[]>([])
  const [trendingProducts, setTrendingProducts] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)

  // Focus input & load trending when opened
  useEffect(() => {
    if (!isOpen) return
    setQuery('')
    setSelectedIndex(0)
    setActiveTab('all')
    const t = setTimeout(() => inputRef.current?.focus(), 30)

    productsService
      .getTopProducts(6)
      .then((res) => {
        if (res) setTrendingProducts(res)
      })
      .catch(() => {})

    return () => clearTimeout(t)
  }, [isOpen])

  // Debounced search against IndiHunt Supabase (products + profiles)
  useEffect(() => {
    if (!isOpen) return
    const trimmed = query.trim()
    if (!trimmed) {
      setProducts([])
      setMakers([])
      setIsSearching(false)
      return
    }

    let cancelled = false
    setIsSearching(true)
    const timer = setTimeout(async () => {
      if (!isSupabaseConfigured()) {
        if (!cancelled) setIsSearching(false)
        return
      }
      try {
        const [prodRes, makerRes] = await Promise.all([
          supabase
            .from('products')
            .select('id, name, slug, tagline, logo_url, upvotes_count, tags')
            .or('is_deleted.is.null,is_deleted.eq.false')
            .neq('status', 'draft')
            .or(`name.ilike.%${trimmed}%,tagline.ilike.%${trimmed}%`)
            .order('upvotes_count', { ascending: false })
            .limit(8),
          supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url, headline, streak_count')
            .or(`username.ilike.%${trimmed}%,full_name.ilike.%${trimmed}%,headline.ilike.%${trimmed}%`)
            .order('streak_count', { ascending: false })
            .limit(6),
        ])

        if (!cancelled) {
          setProducts(prodRes.data || [])
          setMakers(makerRes.data || [])
          setSelectedIndex(0)
        }
      } catch (err) {
        console.warn('Search failed:', err)
      } finally {
        if (!cancelled) setIsSearching(false)
      }
    }, 220)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query, isOpen])

  const visibleProducts = query.trim()
    ? activeTab === 'makers'
      ? []
      : products
    : trendingProducts

  const visibleMakers = query.trim()
    ? activeTab === 'products'
      ? []
      : makers
    : []

  const combinedItems = [
    ...visibleProducts.map((p) => ({ type: 'product' as const, item: p })),
    ...visibleMakers.map((m) => ({ type: 'maker' as const, item: m })),
  ]

  // Keyboard navigation inside modal
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) =>
          combinedItems.length > 0 ? (prev + 1) % combinedItems.length : 0
        )
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) =>
          combinedItems.length > 0
            ? (prev - 1 + combinedItems.length) % combinedItems.length
            : 0
        )
      } else if (e.key === 'Enter' && combinedItems[selectedIndex]) {
        e.preventDefault()
        const target = combinedItems[selectedIndex]
        if (target.type === 'product') {
          navigate(`/product/${target.item.slug || target.item.id}`)
        } else {
          navigate(`/profile/${target.item.username}`)
        }
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, combinedItems, selectedIndex, navigate, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-[#181a1f] border border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Search Input Bar */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-800/90 bg-[#141519]">
          <Search className="w-5 h-5 text-[#ff6154] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, tools, or makers on IndiHunt..."
            className="flex-1 bg-transparent text-sm sm:text-base text-white placeholder-zinc-500 outline-none border-none"
          />
          {isSearching && <Loader2 className="w-4 h-4 text-zinc-400 animate-spin shrink-0" />}
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-1 rounded-md bg-zinc-800/90 text-[10px] font-mono text-zinc-400 hover:text-white border border-zinc-700/70 cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Filter Tabs (when typing) */}
        {query.trim() && (
          <div className="flex items-center gap-2 px-5 py-2.5 border-b border-zinc-800/80 bg-[#16181d] text-xs font-semibold">
            {(
              [
                { id: 'all', label: `All (${products.length + makers.length})` },
                { id: 'products', label: `Products (${products.length})` },
                { id: 'makers', label: `Makers (${makers.length})` },
              ] as { id: SearchTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id)
                  setSelectedIndex(0)
                }}
                className={`px-3 py-1 rounded-full transition cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-[#ff6154] text-white'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Results / Trending Body */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {!query.trim() && (
            <div className="px-2 pt-1 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-zinc-500" />
                Quick Categories
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      if (onSelectCategory) {
                        onSelectCategory(topic)
                      } else {
                        navigate('/')
                      }
                      onClose()
                    }}
                    className="px-3 py-1 rounded-full text-xs bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 transition cursor-pointer"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Products Section */}
          {visibleProducts.length > 0 && (
            <div className="space-y-1">
              <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#ff6154]" />
                {query.trim() ? 'Products' : 'Trending on IndiHunt'}
              </div>
              {visibleProducts.map((p, idx) => {
                const isSelected = selectedIndex === idx
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      navigate(`/product/${p.slug || p.id}`)
                      onClose()
                    }}
                    className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#252832] border border-zinc-700'
                        : 'hover:bg-[#1f2129] border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {p.logo_url ? (
                        <img
                          src={p.logo_url}
                          alt={p.name}
                          className="w-10 h-10 rounded-xl object-cover border border-zinc-700 shrink-0 bg-zinc-900"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-orange-600 text-white font-bold flex items-center justify-center shrink-0">
                          {(p.name || 'P').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">{p.name}</div>
                        <div className="text-xs text-zinc-400 truncate">{p.tagline}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono text-[#ff6154]">
                        <ArrowUp className="w-3 h-3" />
                        {p.upvotes_count || 0}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          {/* Makers Section */}
          {visibleMakers.length > 0 && (
            <div className="space-y-1">
              <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Makers &amp; Hunters
              </div>
              {visibleMakers.map((m, idx) => {
                const combinedIdx = visibleProducts.length + idx
                const isSelected = selectedIndex === combinedIdx
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      navigate(`/profile/${m.username}`)
                      onClose()
                    }}
                    className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#252832] border border-zinc-700'
                        : 'hover:bg-[#1f2129] border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {m.avatar_url ? (
                        <img
                          src={m.avatar_url}
                          alt={m.full_name || m.username}
                          className="w-9 h-9 rounded-full object-cover border border-zinc-700 shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                          {(m.full_name || m.username || 'M').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">
                          {m.full_name || m.username}
                        </div>
                        <div className="text-xs text-zinc-400 truncate">
                          @{m.username} {m.headline ? `• ${m.headline}` : ''}
                        </div>
                      </div>
                    </div>

                    {m.streak_count ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-400 shrink-0">
                        <Flame className="w-3.5 h-3.5 fill-current" />
                        {m.streak_count}d
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          )}

          {/* Empty Search State */}
          {query.trim() && !isSearching && combinedItems.length === 0 && (
            <div className="py-10 text-center space-y-1">
              <p className="text-sm font-semibold text-zinc-300">
                No results for &quot;{query}&quot;
              </p>
              <p className="text-xs text-zinc-500">
                Try searching for another product name, tagline, or maker handle.
              </p>
            </div>
          )}
        </div>

        {/* Footer Keyboard Hints */}
        <div className="px-5 py-2.5 border-t border-zinc-800/80 bg-[#141519] flex items-center justify-between text-[11px] text-zinc-500">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">↑↓</kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="w-3 h-3 text-zinc-400" />
              Open
            </span>
          </div>
          <span>IndiHunt Search</span>
        </div>
      </div>
    </div>
  )
}
