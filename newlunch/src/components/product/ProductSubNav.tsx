import React from 'react'

export type ProductTab = 'overview' | 'reviews' | 'details'

interface ProductSubNavProps {
  activeTab: ProductTab
  onSelectTab: (tab: ProductTab) => void
  commentsCount?: number
  screenshotsCount?: number
}

export const ProductSubNav: React.FC<ProductSubNavProps> = ({
  activeTab,
  onSelectTab,
  commentsCount = 0,
  screenshotsCount = 0,
}) => {
  const tabs: { id: ProductTab; label: string; badge?: string }[] = [
    { id: 'overview', label: 'Overview', badge: screenshotsCount > 0 ? `${screenshotsCount} media` : undefined },
    { id: 'reviews', label: 'Discussion', badge: String(commentsCount) },
    { id: 'details', label: 'Launch & Maker Info' },
  ]

  return (
    <nav
      className="flex items-center gap-2 py-5 overflow-x-auto border-b border-zinc-800"
      data-purpose="section-tabs"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
              isActive
                ? 'bg-[#2a2d35] text-white shadow-sm border border-zinc-700'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-[#1f2127]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isActive ? 'bg-[#FF6154]/20 text-[#FF7064]' : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
