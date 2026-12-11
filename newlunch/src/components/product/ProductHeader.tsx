import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronUp,
  ExternalLink,
  Flame,
  Award,
  Eye,
  MessageSquare,
  Calendar,
  MapPin,
  Globe,
  Code2,
  AtSign,
  Briefcase,
  Share2,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import type { ProductItem } from '@/components/home/types'

interface ProductHeaderProps {
  product: ProductItem
  dbProduct?: any
}

const formatSocialUrl = (val: string, base: string) => {
  if (val.startsWith('http://') || val.startsWith('https://')) return val
  const clean = val.replace(/^@/, '')
  return `${base}${clean}`
}

const formatPricingLabel = (pricing?: string | null) => {
  if (!pricing) return 'Indie Launch'
  return pricing
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

const formatLaunchDate = (dateStr?: string | null) => {
  if (!dateStr) return null
  const parsed = new Date(dateStr)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export const ProductHeader = ({ product, dbProduct }: ProductHeaderProps) => {
  const [showFullBio, setShowFullBio] = useState(false)

  const name = dbProduct?.name || product.name
  const tagline = dbProduct?.tagline || product.tagline
  const description =
    dbProduct?.description ||
    (product as any).description ||
    tagline ||
    'A launched product on IndiHunt.'
  const iconUrl =
    dbProduct?.logo_url ||
    dbProduct?.icon_url ||
    (typeof product.icon === 'string' ? product.icon : '')
  const websiteUrl = dbProduct?.website_url || 'https://indihunt.in'
  const githubUrl = dbProduct?.github_url || null
  const twitterUrl = dbProduct?.twitter_url || null
  const linkedinUrl = dbProduct?.linkedin_url || null
  const topics: string[] = dbProduct?.tags || product.topics || []
  const maker = dbProduct?.maker
  const upvotes = dbProduct?.upvotes_count ?? product.upvotesCount ?? 0
  const commentsCount = dbProduct?.comments_count ?? product.commentsCount ?? 0
  const viewsCount = dbProduct?.views_count ?? null
  const launchDate = formatLaunchDate(dbProduct?.scheduled_for || dbProduct?.created_at)
  const status = dbProduct?.status

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Product link copied to clipboard!')
    } catch {
      toast.info('Share URL: ' + window.location.href)
    }
  }

  return (
    <section
      className="flex flex-col lg:flex-row justify-between gap-8 pb-8 border-b border-zinc-800"
      data-purpose="product-meta-header"
    >
      {/* Left: Product Identity & Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-5">
          {/* App Icon */}
          {iconUrl ? (
            <div className="w-20 h-20 rounded-2xl bg-[#26292e] p-1 shrink-0 flex items-center justify-center shadow-lg border border-zinc-700 overflow-hidden">
              <img src={iconUrl} alt={name} className="w-full h-full object-cover rounded-xl" />
            </div>
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-orange-600 p-3 shrink-0 flex items-center justify-center shadow-lg shadow-orange-950/40 border border-orange-400/20 text-white font-extrabold text-3xl">
              {name.charAt(0).toUpperCase()}
            </div>
          )}

          {/* Title, Badges & Tagline */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {name}
              </h1>
              <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-[#FF6154]/20 text-[#FF7064] border border-[#FF6154]/40">
                {formatPricingLabel(dbProduct?.pricing_type)}
              </span>
              {status && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  {status}
                </span>
              )}
            </div>
            <p className="text-zinc-300 text-base sm:text-lg mt-1.5 font-normal leading-relaxed">
              {tagline}
            </p>

            {/* Launch Date & Views Meta */}
            <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-zinc-400">
              {launchDate && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                  Launched {launchDate}
                </span>
              )}
              {viewsCount !== null && (
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-zinc-500" />
                  {viewsCount.toLocaleString()} views
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-zinc-500" />
                {commentsCount} comments
              </span>
            </div>
          </div>
        </div>

        {/* Maker Info Card */}
        {maker && (
          <div className="mt-5 p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800/90 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Link to={`/profile/${maker.username}`} className="shrink-0 group">
                {maker.avatar_url ? (
                  <img
                    src={maker.avatar_url}
                    alt={maker.full_name || maker.username}
                    className="w-10 h-10 rounded-full object-cover border border-zinc-700 group-hover:border-orange-500 transition"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center">
                    {(maker.full_name || maker.username || 'M').charAt(0)}
                  </div>
                )}
              </Link>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/profile/${maker.username}`}
                    className="text-sm font-bold text-white hover:text-orange-400 transition-colors truncate"
                  >
                    {maker.full_name || maker.username}
                  </Link>
                  <span className="text-xs text-zinc-500">@{maker.username}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-400 border border-emerald-800/50">
                    Maker
                  </span>
                </div>
                {maker.headline && (
                  <p className="text-xs text-zinc-400 mt-0.5 truncate max-w-md">{maker.headline}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
              {maker.location && (
                <span className="inline-flex items-center gap-1 text-zinc-400">
                  <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                  {maker.location}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-orange-400 font-medium">
                <Flame className="w-3.5 h-3.5 fill-current" />
                {maker.streak_count || 0}d streak
              </span>
              <span className="inline-flex items-center gap-1 text-zinc-200 font-medium">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                {maker.karma_points || 0} karma
              </span>
              {maker.website && (
                <a
                  href={formatSocialUrl(maker.website, 'https://')}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-zinc-300 hover:text-white transition"
                >
                  <Globe className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            {Array.isArray(maker.badges) && maker.badges.length > 0 && (
              <div className="w-full flex flex-wrap gap-1.5 pt-2 border-t border-zinc-800/70">
                {maker.badges.map((badge: string) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20"
                  >
                    <Sparkles className="w-3 h-3" />
                    {badge}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tags & External Links */}
        <div className="flex flex-wrap items-center gap-2 mt-5">
          {topics.map((topic) => (
            <span
              key={topic}
              className="inline-flex items-center text-xs text-zinc-300 bg-[#1e2026] px-3 py-1.5 rounded-full border border-zinc-800"
            >
              {topic}
            </span>
          ))}
        </div>

        {/* Action Links Row (Website, GitHub, Twitter, LinkedIn, Share) */}
        <div className="flex flex-wrap items-center gap-2.5 mt-4">
          <a
            className="inline-flex items-center gap-2 text-xs font-semibold text-white bg-[#FF6154] hover:bg-[#e55246] px-4 py-2 rounded-full shadow-md shadow-[#FF6154]/20 transition"
            href={websiteUrl}
            target="_blank"
            rel="noreferrer"
          >
            Visit Website
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {githubUrl && (
            <a
              href={formatSocialUrl(githubUrl, 'https://github.com/')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200 bg-[#252830] hover:bg-[#30343f] px-3.5 py-2 rounded-full border border-zinc-700/80 transition"
            >
              <Code2 className="w-3.5 h-3.5 text-zinc-400" />
              GitHub
            </a>
          )}

          {twitterUrl && (
            <a
              href={formatSocialUrl(twitterUrl, 'https://x.com/')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200 bg-[#252830] hover:bg-[#30343f] px-3.5 py-2 rounded-full border border-zinc-700/80 transition"
            >
              <AtSign className="w-3.5 h-3.5 text-zinc-400" />
              Twitter / X
            </a>
          )}

          {linkedinUrl && (
            <a
              href={formatSocialUrl(linkedinUrl, 'https://linkedin.com/in/')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200 bg-[#252830] hover:bg-[#30343f] px-3.5 py-2 rounded-full border border-zinc-700/80 transition"
            >
              <Briefcase className="w-3.5 h-3.5 text-zinc-400" />
              LinkedIn
            </a>
          )}

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white bg-[#1e2026] hover:bg-[#2a2d35] px-3.5 py-2 rounded-full border border-zinc-800 transition cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share
          </button>
        </div>

        {/* Detailed Description */}
        <div className="mt-6 text-sm text-zinc-300 leading-relaxed font-normal whitespace-pre-wrap bg-[#191b20]/60 p-4 rounded-2xl border border-zinc-800/70">
          <p>
            {showFullBio
              ? description
              : description.length > 420
              ? description.substring(0, 420) + '...'
              : description}
            {description.length > 420 && (
              <button
                type="button"
                onClick={() => setShowFullBio((prev) => !prev)}
                className="text-orange-400 hover:text-orange-300 font-medium ml-1.5 underline decoration-orange-600 underline-offset-2 cursor-pointer"
              >
                {showFullBio ? 'show less' : 'see more'}
              </button>
            )}
          </p>
        </div>
      </div>

      {/* Right: Read-Only IndiHunt Stats Card */}
      <div className="w-full lg:w-72 shrink-0 flex flex-col gap-4" data-purpose="launch-rank-action-card">
        <div className="bg-[#1b1c20] p-5 rounded-2xl border border-zinc-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-3xl font-black text-white tracking-tight flex items-center gap-1.5">
                <ChevronUp className="w-6 h-6 text-[#FF6154]" />
                {upvotes}
              </span>
              <p className="text-xs text-zinc-400 font-medium mt-0.5">IndiHunt Upvotes</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-zinc-800/90 text-[10px] font-semibold text-zinc-400 border border-zinc-700/60">
              Read-Only
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-zinc-800/80">
            <div className="bg-[#141518] rounded-xl p-3 border border-zinc-800/60">
              <div className="text-sm font-bold text-white">{commentsCount}</div>
              <div className="text-[11px] text-zinc-400">Comments</div>
            </div>
            <div className="bg-[#141518] rounded-xl p-3 border border-zinc-800/60">
              <div className="text-sm font-bold text-white">
                {viewsCount !== null ? viewsCount.toLocaleString() : '—'}
              </div>
              <div className="text-[11px] text-zinc-400">Views</div>
            </div>
          </div>

          <a
            href={websiteUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full py-3 px-4 rounded-xl font-bold text-xs tracking-wide bg-gradient-to-r from-[#FF6154] to-[#e55246] hover:from-[#ff7266] hover:to-[#eb5b4f] text-white shadow-lg shadow-[#FF6154]/20 flex items-center justify-center gap-2 transition"
          >
            <span>Open Product Website</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </section>
  )
}
