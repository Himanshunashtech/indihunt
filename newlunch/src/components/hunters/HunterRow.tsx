import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronUp, MessageSquare } from 'lucide-react'
import { type Hunter } from './mockData'

interface HunterRowProps {
  hunter: Hunter
}

export const HunterRow: React.FC<HunterRowProps> = ({ hunter }) => {
  const navigate = useNavigate()
  const cleanHandle = hunter.handle.replace('@', '')

  return (
    <article
      onClick={() => navigate(`/profile/${cleanHandle}`)}
      className="bg-[#191a1f] hover:bg-[#20222a] border border-[#282b34] hover:border-[#383c48] rounded-2xl p-4 sm:p-5 transition-all duration-200 flex items-center justify-between gap-4 group cursor-pointer shadow-sm"
    >
      {/* Left: Rank, Avatar, Name & Handle */}
      <div className="flex items-center gap-4 sm:gap-6 min-w-0">
        <span className="text-sm sm:text-base font-bold text-zinc-400 w-5 sm:w-7 text-center flex-shrink-0 font-mono">
          {hunter.rank}
        </span>

        {/* Avatar */}
        <div className="relative flex-shrink-0">
          {hunter.avatar ? (
            <img
              src={hunter.avatar}
              alt={hunter.name}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover border border-zinc-700/80 shadow-md group-hover:scale-105 transition-transform"
            />
          ) : (
            <div
              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full ${hunter.avatarBg || 'bg-blue-600'} flex items-center justify-center font-bold text-white text-base sm:text-lg border border-zinc-700/80 shadow-md group-hover:scale-105 transition-transform`}
            >
              {hunter.avatarInitial || hunter.name[0]}
            </div>
          )}
        </div>

        {/* Name & Handle */}
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-white group-hover:text-[#ff6154] transition-colors truncate">
            {hunter.name}
          </h2>
          <p className="text-xs text-zinc-400 truncate mt-0.5">
            {hunter.handle}
          </p>
        </div>
      </div>

      {/* Right: Upvotes, Comments, and Hunts Count */}
      <div className="flex items-center gap-5 sm:gap-10 flex-shrink-0">
        {/* Upvotes */}
        <div className="flex flex-col items-center text-zinc-300 min-w-[36px]">
          <ChevronUp className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors" />
          <span className="text-xs sm:text-sm font-bold text-zinc-200">
            {hunter.upvotesCount}
          </span>
        </div>

        {/* Comments */}
        <div className="flex flex-col items-center text-zinc-300 min-w-[36px]">
          <MessageSquare className="w-3.5 h-3.5 text-zinc-400 group-hover:text-white transition-colors mt-0.5" />
          <span className="text-xs sm:text-sm font-bold text-zinc-200 mt-0.5">
            {hunter.commentsCount}
          </span>
        </div>

        {/* Hunts Count (Highlighted in Orange) */}
        <div className="flex flex-col items-center justify-center min-w-[54px] text-right">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            HUNTS
          </span>
          <span className="text-base sm:text-lg font-extrabold text-[#f97316]">
            {hunter.huntsCount}
          </span>
        </div>
      </div>
    </article>
  )
}
