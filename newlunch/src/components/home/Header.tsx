import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Search, Menu, X } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { SearchModal } from './SearchModal'

interface HeaderProps {
  searchQuery: string
  onSearchChange: (q: string) => void
  selectedCategory?: string | null
  onSelectCategory?: (cat: string | null) => void
  isProductPage?: boolean
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange: _onSearchChange,
  selectedCategory,
  onSelectCategory,
  isProductPage = false,
}) => {
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false)
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false)
  const location = useLocation()

  // Global Cmd+K / Ctrl+K shortcut for SearchModal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsSearchModalOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Auto-close drawer on route navigation
  useEffect(() => {
    setIsMobileDrawerOpen(false)
  }, [location.pathname])

  // Prevent background body scroll when drawer is open
  useEffect(() => {
    if (isMobileDrawerOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isMobileDrawerOpen])

  return (
    <>
      <header
        className="sticky top-0 z-40 bg-[#26292e]/95 backdrop-blur-md border-b border-[#373b43]"
        data-purpose="top-navigation"
      >
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* Left: Hamburger (Mobile) + Logo & Search */}
          <div className="flex items-center gap-3 sm:gap-6 flex-1 min-w-0">
            {/* Hamburger Button (Mobile only) */}
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1.5 rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition cursor-pointer flex-shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Brand Logo */}
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <img
                src="/favicon.ico"
                alt="IndiHunt"
                className="w-9 h-9 rounded-xl object-cover shadow-sm shadow-orange-500/30 group-hover:scale-105 transition-transform border border-zinc-700/60"
              />
              <span className="font-bold text-lg text-white tracking-tight hidden sm:inline">
                IndiHunt
              </span>
            </Link>

            {/* Global Search trigger (opens IndiHunt Search Modal) */}
            <button
              type="button"
              onClick={() => setIsSearchModalOpen(true)}
              className="hidden sm:flex relative max-w-md w-full min-w-0 items-center justify-between bg-[#181a1d] hover:bg-[#1e2026] text-sm text-slate-400 pl-3.5 pr-3 py-2 rounded-full border border-[#373b43] hover:border-[#FF6154]/70 transition cursor-pointer"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Search className="w-4 h-4 shrink-0 text-slate-400" />
                <span className="truncate">{searchQuery || 'Search IndiHunt...'}</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-zinc-800/90 text-[10px] font-mono text-zinc-400 border border-zinc-700/60 shrink-0 ml-2">
                ⌘ K
              </kbd>
            </button>
          </div>

          {/* Right Navigation Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="text-[11px] font-semibold text-zinc-400 px-3 py-1.5 rounded-full bg-[#181a1d] border border-[#373b43]">
              IndiHunt • Read-only Theme
            </span>
          </div>
        </div>
      </header>

      {/* IndiHunt Search Modal */}
      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelectCategory={onSelectCategory}
      />

      {/* Mobile Slide-Out Drawer Overlay */}
      {isMobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop Blur Overlay */}
          <div
            onClick={() => setIsMobileDrawerOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
          />

          {/* Slide-in Drawer Container */}
          <div className="fixed inset-y-0 left-0 max-w-[320px] w-full bg-[#26292e] border-r border-zinc-800 shadow-2xl z-50 flex flex-col animate-in slide-in-from-left duration-250">
            {/* Drawer Top Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/90 bg-[#212328]">
              <div className="flex items-center gap-2.5">
                <img
                  src="/favicon.ico"
                  alt="IndiHunt"
                  className="w-8 h-8 rounded-xl object-cover shadow-sm border border-zinc-700/60"
                />
                <span className="font-bold text-base text-white tracking-tight">
                  IndiHunt
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Scrollable Content: Entire Side Panel */}
            <div className="flex-1 overflow-y-auto overscroll-contain">
              <Sidebar
                className="border-none p-4 sm:p-5 bg-transparent space-y-6 lg:col-span-12"
                selectedCategory={selectedCategory}
                onSelectCategory={onSelectCategory}
                isProductPage={isProductPage}
                onCloseMobile={() => setIsMobileDrawerOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
