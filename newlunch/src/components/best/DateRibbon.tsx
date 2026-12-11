import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PeriodType } from '@/pages/BestProductsPage'

export const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

export interface WeekRange {
  label: string
  startDay: number
  endDay: number
}

export const getWeeksForMonth = (year: number, monthIdx: number): WeekRange[] => {
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate()
  const monthName = MONTHS[monthIdx] || 'Jan'
  const weeks: WeekRange[] = []
  for (let start = 1; start <= daysInMonth; start += 7) {
    const end = Math.min(start + 6, daysInMonth)
    weeks.push({
      label: `${monthName} ${start}—${end}`,
      startDay: start,
      endDay: end,
    })
  }
  return weeks
}

const currentYear = new Date().getFullYear()
const YEARS = Array.from({ length: 5 }, (_, i) => String(currentYear - 4 + i))

interface DateRibbonProps {
  period: PeriodType
  selectedDay: number
  onSelectDay: (day: number) => void
  selectedWeek: string
  onSelectWeek: (week: string) => void
  selectedMonth: string
  onSelectMonth: (month: string) => void
  selectedYear: string
  onSelectYear: (year: string) => void
}

export const DateRibbon: React.FC<DateRibbonProps> = ({
  period,
  selectedDay,
  onSelectDay,
  selectedWeek,
  onSelectWeek,
  selectedMonth,
  onSelectMonth,
  selectedYear,
  onSelectYear,
}) => {
  const yearNum = Number(selectedYear) || currentYear
  const monthIdx = Math.max(0, MONTHS.indexOf(selectedMonth))
  const daysInMonth = new Date(yearNum, monthIdx + 1, 0).getDate()
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const weeks = getWeeksForMonth(yearNum, monthIdx)

  const currentWeekIdx = weeks.findIndex((w) => w.label === selectedWeek)

  const handlePrevWeek = () => {
    if (currentWeekIdx > 0) {
      onSelectWeek(weeks[currentWeekIdx - 1].label)
    }
  }
  const handleNextWeek = () => {
    if (currentWeekIdx >= 0 && currentWeekIdx < weeks.length - 1) {
      onSelectWeek(weeks[currentWeekIdx + 1].label)
    }
  }

  const handlePrevDay = () => {
    if (selectedDay > 1) {
      onSelectDay(selectedDay - 1)
    }
  }
  const handleNextDay = () => {
    if (selectedDay < daysInMonth) {
      onSelectDay(selectedDay + 1)
    }
  }

  if (period === 'weekly') {
    return (
      <div className="mt-6 mb-8 bg-[#1a1b20] border border-[#272a33] rounded-2xl p-2.5 flex items-center justify-between overflow-x-auto text-xs text-slate-400 select-none shadow-sm">
        <button
          type="button"
          aria-label="Previous week"
          onClick={handlePrevWeek}
          className="px-2.5 py-1.5 hover:text-white transition-colors text-slate-400 font-bold disabled:opacity-30 cursor-pointer flex-shrink-0"
          disabled={currentWeekIdx <= 0}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 sm:gap-3 flex-1 justify-center px-2 flex-wrap">
          {weeks.map((w) => {
            const isActive = w.label === selectedWeek
            return (
              <button
                type="button"
                key={w.label}
                onClick={() => onSelectWeek(w.label)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#ff6154]/20 text-[#ff6154] font-bold border border-[#ff6154]/30 shadow-inner'
                    : 'text-slate-400 hover:text-white hover:bg-[#252830] bg-[#1e2026]/50'
                }`}
              >
                {w.label}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          aria-label="Next week"
          onClick={handleNextWeek}
          className="px-2.5 py-1.5 hover:text-white transition-colors text-slate-400 font-bold disabled:opacity-30 cursor-pointer flex-shrink-0"
          disabled={currentWeekIdx < 0 || currentWeekIdx >= weeks.length - 1}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    )
  }

  if (period === 'monthly') {
    return (
      <div className="mt-6 mb-8 bg-[#1a1b20] border border-[#272a33] rounded-2xl p-2.5 flex items-center justify-between overflow-x-auto text-xs text-slate-400 select-none shadow-sm">
        <div className="flex items-center gap-2 flex-1 justify-center px-2 flex-wrap">
          {MONTHS.map((m) => {
            const isActive = m === selectedMonth
            return (
              <button
                type="button"
                key={m}
                onClick={() => onSelectMonth(m)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#ff6154]/20 text-[#ff6154] font-bold border border-[#ff6154]/30 shadow-inner'
                    : 'text-slate-400 hover:text-white hover:bg-[#252830]'
                }`}
              >
                {m}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  if (period === 'yearly') {
    return (
      <div className="mt-6 mb-8 bg-[#1a1b20] border border-[#272a33] rounded-2xl p-2.5 flex items-center justify-between overflow-x-auto text-xs text-slate-400 select-none shadow-sm">
        <div className="flex items-center gap-3 flex-1 justify-center px-2 flex-wrap">
          {YEARS.map((y) => {
            const isActive = y === selectedYear
            return (
              <button
                type="button"
                key={y}
                onClick={() => onSelectYear(y)}
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#ff6154]/20 text-[#ff6154] font-bold border border-[#ff6154]/30 shadow-inner'
                    : 'text-slate-400 hover:text-white hover:bg-[#252830]'
                }`}
              >
                {y}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  // Daily ribbon default
  return (
    <div className="mt-6 mb-8 bg-[#1a1b20] border border-[#272a33] rounded-2xl p-2.5 flex items-center justify-between overflow-x-auto text-xs text-slate-400 select-none shadow-sm">
      <button
        type="button"
        aria-label="Previous day"
        onClick={handlePrevDay}
        className="px-2.5 py-1.5 hover:text-white transition-colors text-slate-400 font-bold disabled:opacity-30 cursor-pointer shrink-0"
        disabled={selectedDay <= 1}
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div
        className="flex items-center gap-1 flex-nowrap overflow-x-auto px-1 flex-1 justify-start sm:justify-between"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {days.map((d) => {
          const isActive = d === selectedDay
          return (
            <button
              type="button"
              key={d}
              onClick={() => onSelectDay(d)}
              className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-[#ff6154]/20 text-[#ff6154] font-bold border border-[#ff6154]/30 shadow-inner'
                  : 'text-slate-400 hover:text-white hover:bg-[#252830]'
              }`}
            >
              {d}
            </button>
          )
        })}
      </div>

      <button
        type="button"
        aria-label="Next day"
        onClick={handleNextDay}
        className="px-2.5 py-1.5 hover:text-white transition-colors text-slate-400 font-bold disabled:opacity-30 cursor-pointer shrink-0"
        disabled={selectedDay >= daysInMonth}
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  )
}
