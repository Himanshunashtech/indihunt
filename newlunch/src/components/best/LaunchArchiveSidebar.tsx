import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { 
  Home, 
  Rocket, 
  Newspaper, 
  Users, 
  Award,
  Info 
} from 'lucide-react'
import { ARCHIVE_MONTHS, ARCHIVE_YEARS } from './mockData'
import { toast } from 'sonner'

export const LaunchArchiveSidebar: React.FC = () => {
  const [selectedMonth, setSelectedMonth] = useState('October')
  const [selectedYear, setSelectedYear] = useState('2026')

  return (
    <aside className="space-y-6">
      {/* Main Nav Items Box */}
      <nav className="bg-[#1b1c20] rounded-2xl p-3 border border-[#30333b] shadow-sm space-y-1">
        <Link
          to="/"
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-[#252830] transition-colors text-sm font-medium"
        >
          <Home className="w-4 h-4 text-slate-400" />
          <span>Home</span>
        </Link>

        <Link
          to="/"
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-[#252830] transition-colors text-sm font-medium"
        >
          <Rocket className="w-4 h-4 text-slate-400" />
          <span>Launches</span>
        </Link>

        {/* Highlighted Active Tab: Best Products */}
        <Link
          to="/best-products"
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#ff6154]/15 text-[#ff6154] font-semibold border border-[#ff6154]/25 text-sm shadow-sm"
        >
          <Award className="w-4 h-4 text-[#ff6154]" />
          <span>Best Products</span>
        </Link>

        <a
          href="/#news"
          onClick={() => toast.info('Navigating to News & Stories')}
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-[#252830] transition-colors text-sm font-medium"
        >
          <Newspaper className="w-4 h-4 text-slate-400" />
          <span>News & Stories</span>
        </a>

        <a
          href="/#top-hunters"
          onClick={() => toast.info('Navigating to Community')}
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-[#252830] transition-colors text-sm font-medium"
        >
          <Users className="w-4 h-4 text-slate-400" />
          <span>Community Forums</span>
        </a>
      </nav>

      {/* Launch Archive Box */}
      <div className="bg-[#1b1c20] rounded-2xl p-4 border border-[#30333b] shadow-sm">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 pb-2 border-b border-[#252831]">
          Launch Archive
        </h3>
        <div className="space-y-2">
          <div className="font-bold text-sm text-white flex items-center justify-between">
            <span>{selectedYear}</span>
            <span className="text-[10px] text-slate-500 bg-[#252830] px-2 py-0.5 rounded-full border border-slate-700/50">
              Current
            </span>
          </div>
          <ul className="space-y-1 pl-2 border-l-2 border-[#2b2d37] text-xs">
            {ARCHIVE_MONTHS.map((m) => {
              const isActive = selectedMonth === m.name
              return (
                <li key={m.name}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMonth(m.name)
                      toast.info(`Viewing archive for ${m.name} ${selectedYear}`)
                    }}
                    className={`w-full flex items-center gap-2 py-1 px-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#ff6154]/15 text-[#ff6154] font-semibold border border-[#ff6154]/25'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-[#20222a]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isActive ? 'bg-[#ff6154]' : 'bg-slate-600'
                      }`}
                    />
                    {m.name}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
        <div className="mt-4 pt-3 border-t border-[#252831] space-y-1 text-xs">
          {ARCHIVE_YEARS.map((year) => (
            <button
              key={year}
              type="button"
              onClick={() => {
                setSelectedYear(year)
                toast.info(`Switched to Year ${year} archives`)
              }}
              className="block w-full text-left font-semibold text-slate-400 hover:text-white py-1 transition-colors cursor-pointer"
            >
              {year}
            </button>
          ))}
        </div>
      </div>

      {/* Top Makers Mini-Card */}
      <div className="bg-[#1b1c20] rounded-2xl p-4 border border-[#30333b] shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">Top Makers</span>
          </div>
          <button
            type="button"
            onClick={() => toast.info('Opening Makers Directory')}
            className="text-[11px] text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            View all
          </button>
        </div>
        <div className="flex items-center -space-x-2">
          <div 
            onClick={() => toast.info('Maker: William (Founder)')}
            className="w-8 h-8 rounded-full bg-emerald-600 border-2 border-[#1b1c20] flex items-center justify-center text-xs font-bold text-white cursor-pointer hover:scale-110 transition"
          >
            W
          </div>
          <div 
            onClick={() => toast.info('Maker: Paul (Lead Architect)')}
            className="w-8 h-8 rounded-full bg-indigo-600 border-2 border-[#1b1c20] flex items-center justify-center text-xs font-bold text-white cursor-pointer hover:scale-110 transition"
          >
            P
          </div>
          <div 
            onClick={() => toast.info('Maker: Sarah (AI Researcher)')}
            className="w-8 h-8 rounded-full bg-amber-600 border-2 border-[#1b1c20] flex items-center justify-center text-xs font-bold text-white cursor-pointer hover:scale-110 transition"
          >
            S
          </div>
          <div 
            onClick={() => toast.info('28 more active makers this month')}
            className="w-8 h-8 rounded-full bg-[#2a2d36] border-2 border-[#1b1c20] flex items-center justify-center text-[10px] font-bold text-slate-300 cursor-pointer hover:scale-110 transition"
          >
            +28
          </div>
        </div>
      </div>

      {/* Quick Tips / Archive Insights Card */}
      <div className="bg-[#1b1c20] rounded-2xl p-4 border border-[#30333b] shadow-sm text-xs text-slate-400 space-y-2">
        <div className="flex items-center gap-1.5 font-semibold text-slate-300">
          <Info className="w-3.5 h-3.5 text-orange-400" />
          <span>Archive Insights</span>
        </div>
        <p className="leading-relaxed text-zinc-400">
          Leaderboards snapshot every 24 hours at 12:01 AM PT. Explore the greatest products ranked by the community.
        </p>
      </div>
    </aside>
  )
}
