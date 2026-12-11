import React, { useState } from 'react'
import { User, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'

export interface TeamMember {
  id: string
  name: string
  role: string
  avatar: string
  badgeType: 'hunter' | 'maker'
  badgeLabel: 'H' | 'M'
  handle?: string
}

const DEFAULT_TEAM: TeamMember[] = [
  {
    id: '1',
    name: 'Hunter X',
    role: 'Hunter & Community Lead',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    badgeType: 'hunter',
    badgeLabel: 'H',
    handle: '@hunter_x'
  },
  {
    id: '2',
    name: 'Alex Rivera',
    role: 'Maker & Co-Founder',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    badgeType: 'maker',
    badgeLabel: 'M',
    handle: '@alexrivera'
  },
  {
    id: '3',
    name: 'Sarah Chen',
    role: 'Maker & Lead Engineer',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
    badgeType: 'maker',
    badgeLabel: 'M',
    handle: '@sarahchen'
  }
]

interface LaunchTeamWidgetProps {
  members?: TeamMember[]
}

export const LaunchTeamWidget: React.FC<LaunchTeamWidgetProps> = ({ members = DEFAULT_TEAM }) => {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <section 
      aria-label="Launch Team" 
      className="rounded-3xl bg-[#1c1e22] border border-[#2c2f35] p-5 shadow-lg transition-all"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-zinc-800/80 border border-zinc-700/60 flex items-center justify-center text-zinc-300 shadow-inner">
            <User className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-white tracking-tight">Launch Team</h2>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2a2d34] hover:bg-[#343842] text-xs font-medium text-zinc-300 hover:text-white border border-[#3a3e47] transition cursor-pointer"
        >
          <span>{isExpanded ? 'Show less' : 'Show more'}</span>
          {isExpanded ? (
            <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
          )}
        </button>
      </div>

      {/* Collapsed Avatar Stack */}
      {!isExpanded ? (
        <div className="mt-4 flex items-center gap-3">
          {members.map((member) => (
            <div 
              key={member.id} 
              className="relative group cursor-pointer"
              onClick={() => toast.info(`${member.name} (${member.role})`)}
              title={`${member.name} - ${member.role}`}
            >
              <img
                src={member.avatar}
                alt={member.name}
                className="w-10 h-10 rounded-full object-cover border-2 border-zinc-700/80 group-hover:border-zinc-400 transition"
              />
              <span
                className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white border-2 border-[#1c1e22] ${
                  member.badgeType === 'hunter' 
                    ? 'bg-zinc-600' 
                    : 'bg-[#10b981]'
                }`}
              >
                {member.badgeLabel}
              </span>
            </div>
          ))}
        </div>
      ) : (
        /* Expanded Member Details */
        <div className="mt-4 space-y-3 pt-3 border-t border-zinc-800/80 animate-in fade-in duration-200">
          {members.map((member) => (
            <div
              key={member.id}
              onClick={() => toast.info(`Viewing profile for ${member.name}`)}
              className="flex items-center justify-between p-2 rounded-xl hover:bg-[#25282f] transition cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative flex-shrink-0">
                  <img
                    src={member.avatar}
                    alt={member.name}
                    className="w-9 h-9 rounded-full object-cover border border-zinc-700"
                  />
                  <span
                    className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white border border-[#1c1e22] ${
                      member.badgeType === 'hunter' 
                        ? 'bg-zinc-600' 
                        : 'bg-[#10b981]'
                    }`}
                  >
                    {member.badgeLabel}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white group-hover:text-orange-400 transition truncate">
                    {member.name}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">{member.role}</p>
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-300 flex-shrink-0" />
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
