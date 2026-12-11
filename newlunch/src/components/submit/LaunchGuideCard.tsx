import React from 'react'
import { Check, BookOpen } from 'lucide-react'
import { toast } from 'sonner'

interface LaunchGuideCardProps {
  score?: number
  storyDone?: boolean
  mediaDone?: boolean
  socialsDone?: boolean
  commentDone?: boolean
}

export const LaunchGuideCard: React.FC<LaunchGuideCardProps> = ({
  score = 85,
  storyDone = true,
  mediaDone = true,
  socialsDone = false,
  commentDone = true,
}) => {
  // SVG circle calculations for r=26 (circumference ~163.36)
  const circumference = 163.36
  const strokeDashoffset = circumference - (circumference * score) / 100

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Launch Guide & Readiness Score Card */}
      <div className="bg-[#1b1c20] rounded-3xl p-6 shadow-xl space-y-6 relative overflow-hidden border border-[#30333b]">
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-[#ff6154]/10 rounded-full blur-2xl pointer-events-none" />

        {/* Circular Score & Status */}
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
              Launch Readiness
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">
              {score >= 90 ? 'Ready to Blast Off! 🚀' : 'Almost Ready!'}
            </h2>
          </div>

          {/* SVG Progress Ring */}
          <div className="relative flex items-center justify-center w-16 h-16 shrink-0">
            <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 64 64">
              <circle
                className="text-[#252831]"
                cx="32"
                cy="32"
                fill="transparent"
                r="26"
                stroke="currentColor"
                strokeWidth="5"
              />
              <circle
                className="text-[#ff6154] transition-all duration-700 ease-out"
                cx="32"
                cy="32"
                fill="transparent"
                r="26"
                stroke="currentColor"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                strokeWidth="5"
              />
            </svg>
            <span className="absolute text-xs font-black text-white font-mono">
              {score}%
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-[#252831] h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-[#ff6154] to-amber-400 h-full rounded-full transition-all duration-500"
            style={{ width: `${score}%` }}
          />
        </div>

        {/* Interactive Steps Checklist */}
        <div className="space-y-3 pt-1 text-xs">
          {/* Step 1 */}
          <div className="flex items-start gap-3 p-2.5 rounded-2xl bg-[#22252c] transition-colors">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
              storyDone ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[#ff6154]/20 text-[#ff6154]'
            }`}>
              {storyDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <span className="w-2 h-2 rounded-full bg-[#ff6154]" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-slate-200 font-semibold mb-0.5">
                <span>1. Craft your Story</span>
                <span className={`text-[10px] font-bold uppercase ${storyDone ? 'text-emerald-400' : 'text-[#ff6154]'}`}>
                  {storyDone ? 'Done' : 'In Progress'}
                </span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Tagline, product title, and core description filled.
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex items-start gap-3 p-2.5 rounded-2xl bg-[#22252c] transition-colors">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
              mediaDone ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[#ff6154]/20 text-[#ff6154]'
            }`}>
              {mediaDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <span className="w-2 h-2 rounded-full bg-[#ff6154]" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-slate-200 font-semibold mb-0.5">
                <span>2. Show, Don't Tell</span>
                <span className={`text-[10px] font-bold uppercase ${mediaDone ? 'text-emerald-400' : 'text-[#ff6154]'}`}>
                  {mediaDone ? 'Done' : 'In Progress'}
                </span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Screenshots &amp; interactive product walkthrough verified.
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex items-start gap-3 p-2.5 rounded-2xl bg-[#22252c] transition-colors">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
              socialsDone ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[#ff6154]/20 text-[#ff6154]'
            }`}>
              {socialsDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <span className="w-2 h-2 rounded-full bg-[#ff6154]" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-slate-200 font-semibold mb-0.5">
                <span>3. Repos &amp; Links</span>
                <span className={`text-[10px] font-bold uppercase ${socialsDone ? 'text-emerald-400' : 'text-[#ff6154]'}`}>
                  {socialsDone ? 'Done' : 'Pending'}
                </span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                GitHub repository &amp; verified social links connected.
              </p>
            </div>
          </div>

          {/* Step 4: First Comment */}
          <div className="flex items-start gap-3 p-2.5 rounded-2xl bg-[#22252c] transition-colors">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
              commentDone ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[#ff6154]/20 text-[#ff6154]'
            }`}>
              {commentDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <span className="w-2 h-2 rounded-full bg-[#ff6154]" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-slate-200 font-semibold mb-0.5">
                <span>4. Maker's First Comment</span>
                <span className={`text-[10px] font-bold uppercase ${commentDone ? 'text-emerald-400' : 'text-[#ff6154]'}`}>
                  {commentDone ? 'Done' : 'Recommended'}
                </span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Introduce yourself, founding journey &amp; invite community Q&amp;A.
              </p>
            </div>
          </div>

          {/* Step 5: Launch Timing */}
          <div className="flex items-start gap-3 p-2.5 rounded-2xl bg-[#22252c] opacity-85 transition-colors">
            <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-slate-300 font-semibold mb-0.5">
                <span>5. Launch Timing</span>
                <span className="text-[10px] text-emerald-400 font-bold uppercase">Scheduled</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Synchronized with daily 12:01 AM PT community leaderboards.
              </p>
            </div>
          </div>
        </div>

        {/* Maker Resources CTA Link */}
        <div className="pt-2 border-t border-zinc-800/80">
          <button
            type="button"
            onClick={() => toast.info('Maker Success Guide opened!')}
            className="inline-flex items-center justify-between w-full p-3 rounded-2xl bg-[#252830] hover:bg-[#2e323c] text-xs font-semibold text-slate-200 transition-all cursor-pointer group"
          >
            <span className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#ff6154]" />
              <span>Read Maker Success Guide</span>
            </span>
            <span className="text-slate-400 group-hover:text-white transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
