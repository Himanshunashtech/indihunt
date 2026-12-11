import React, { useState } from 'react'
import { ARCHIVE_MONTHS, ARCHIVE_YEARS } from './mockData'
import { toast } from 'sonner'

export const LaunchArchiveCard: React.FC = () => {
  const [selectedMonth, setSelectedMonth] = useState('October')
  const [selectedYear, setSelectedYear] = useState('2026')

  return (
    <div className="bg-[#1b1c20] rounded-2xl p-4 border border-[#30333b] shadow-sm transition-all animate-in fade-in duration-300">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 pb-2 border-b border-[#252831]">
        Launch Archive
      </h3>
      <div className="space-y-2">
        <div className="font-bold text-sm text-white flex items-center justify-between">
          <span>{selectedYear}</span>
          <span className="text-[10px] text-blue-400 bg-blue-900/30 px-2 py-0.5 rounded-full border border-blue-800/40 font-medium">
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
                  className={`w-full flex items-center gap-2 py-1.5 px-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white font-semibold shadow-sm'
                      : 'text-slate-400 hover:text-blue-400 hover:bg-blue-600/10'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActive ? 'bg-white' : 'bg-slate-600'
                    }`}
                  />
                  <span>{m.name}</span>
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
            className={`block w-full text-left font-semibold py-1 px-1 rounded transition-colors cursor-pointer ${
              selectedYear === year
                ? 'text-blue-400 font-bold bg-blue-600/10'
                : 'text-slate-400 hover:text-blue-400 hover:bg-blue-600/10'
            }`}
          >
            {year}
          </button>
        ))}
      </div>
    </div>
  )
}
