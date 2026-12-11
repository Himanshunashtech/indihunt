import React, { useState, useEffect, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Flame,
  Calendar,
  MapPin,
  Zap,
  ArrowUp,
  Rocket,
  Award,
  MessageSquare,
  BadgeCheck,
  Layers,
  Heart,
  ArrowLeft,
  Share2,
  ExternalLink,
  Globe,
  Code2,
  AtSign,
  Briefcase,
  Sparkles,
  Eye,
  Users,
} from 'lucide-react'
import { profilesService } from '@/services/supabase/profiles.service'
import { toast } from 'sonner'
import { useSeo } from '@/hooks/useSeo'

const formatSocialUrl = (val: string, base: string) => {
  if (val.startsWith('http://') || val.startsWith('https://')) return val
  return `${base}${val.replace(/^@/, '')}`
}

export const PublicProfilePage: React.FC = () => {
  const { username } = useParams<{ username?: string }>()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'products' | 'upvoted'>('products')
  const [telemetry, setTelemetry] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)

  const cleanParam = username ? decodeURIComponent(username).replace(/^@/, '').trim() : ''

  const loadProfileTelemetry = useCallback(async () => {
    setIsLoading(true)
    setTelemetry(null)
    if (!cleanParam) {
      setIsLoading(false)
      return
    }
    try {
      const data = await profilesService.getMakerTelemetry(cleanParam)
      setTelemetry(data)
    } catch (err) {
      console.warn('Error loading public maker telemetry:', err)
    } finally {
      setIsLoading(false)
    }
  }, [cleanParam])

  useEffect(() => {
    loadProfileTelemetry()
  }, [loadProfileTelemetry])

  const seoProfile = telemetry?.profile
  const seoDisplayName = seoProfile?.full_name || (cleanParam ? `@${cleanParam}` : 'Maker Profile')
  const seoBio =
    seoProfile?.headline ||
    seoProfile?.bio ||
    `Explore ${seoDisplayName}'s launched products, upvotes, and maker streak on IndiHunt.`

  useSeo({
    title: `${seoDisplayName} (@${seoProfile?.username || cleanParam || 'maker'})`,
    description: seoBio.slice(0, 160),
    path: cleanParam ? `/profile/${cleanParam}` : '/profile',
    type: 'profile',
    image: seoProfile?.avatar_url || 'https://indihunt.in/og-image.webp',
    jsonLd: seoProfile
      ? {
          '@context': 'https://schema.org',
          '@type': 'ProfilePage',
          mainEntity: {
            '@type': 'Person',
            name: seoDisplayName,
            alternateName: `@${seoProfile.username || cleanParam}`,
            description: seoBio,
            url: `https://new.indihunt.in/profile/${seoProfile.username || cleanParam}`,
          },
        }
      : null,
  })

  const handleShareProfile = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Profile link copied to clipboard!')
    } catch {
      toast.info('Share URL: ' + window.location.href)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#141518] flex items-center justify-center text-white">
        <div className="w-8 h-8 border-2 border-[#ff6154] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!telemetry?.profile) {
    return (
      <div className="min-h-screen bg-[#141518] text-zinc-100 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-[#1b1c20] border border-zinc-800 flex items-center justify-center text-2xl font-bold text-zinc-500">
          ?
        </div>
        <h1 className="text-2xl font-bold text-white">Profile Not Found</h1>
        <p className="text-sm text-zinc-400 max-w-md">
          No IndiHunt profile found for <span className="font-mono text-zinc-200">@{cleanParam}</span>.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#ff6154] hover:bg-[#e55246] text-xs font-bold text-white transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Feed
        </button>
      </div>
    )
  }

  const profile = telemetry.profile
  const stats = telemetry.stats || {}
  const launchedProducts: any[] = telemetry.products || []
  const upvotedProducts: any[] = telemetry.upvotedProducts || []

  const displayHandle = profile.username || cleanParam
  const displayName = profile.full_name || displayHandle
  const avatarUrl = profile.avatar_url
  const headline = profile.headline
  const bio = profile.bio
  const githubUrl = profile.github_url
  const twitterUrl = profile.twitter_url
  const linkedinUrl = profile.linkedin_url
  const websiteUrl = profile.website || profile.website_url
  const badges: string[] = Array.isArray(profile.badges) ? profile.badges : []

  return (
    <div className="min-h-screen bg-[#141518] text-zinc-100 font-sans selection:bg-[#ff6154]/25 selection:text-[#ff6154] p-3 sm:p-6 lg:p-10 flex flex-col items-center">
      {/* Standalone Minimal Top Header Bar (Read-only) */}
      <div className="w-full max-w-5xl flex items-center justify-between gap-4 pb-6 pt-2">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1b1c20] hover:bg-[#252830] text-xs font-semibold text-slate-300 hover:text-white border border-zinc-800 transition-all cursor-pointer shadow-md"
        >
          <ArrowLeft className="w-4 h-4 text-slate-400" />
          <span>Back to IndiHunt</span>
        </button>

        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-semibold text-zinc-400 px-3 py-1.5 rounded-full bg-[#1b1c20] border border-zinc-800 hidden sm:inline-block">
            IndiHunt • Read-only Theme
          </span>
          <button
            type="button"
            onClick={handleShareProfile}
            className="p-2 sm:px-3.5 sm:py-2 rounded-xl bg-[#1b1c20] hover:bg-[#252830] text-xs font-semibold text-slate-300 hover:text-white border border-zinc-800 transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
            title="Share Profile"
          >
            <Share2 className="w-4 h-4 text-slate-400" />
            <span className="hidden sm:inline">Share Profile</span>
          </button>
        </div>
      </div>

      {/* Main Standalone Profile Container */}
      <div className="w-full max-w-5xl space-y-8 animate-in fade-in duration-300">
        {/* SECTION 1: Maker Hero Profile Card */}
        <div className="p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-2xl relative overflow-hidden">
          <div className="absolute -top-12 -left-12 w-64 h-64 bg-[#ff6154]/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-12 -right-12 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            {/* Avatar & Maker Credentials */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 min-w-0">
              <div className="relative flex-shrink-0">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-zinc-800 shadow-xl border-2 border-orange-500/40 flex items-center justify-center">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl font-extrabold text-white">
                      {displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                {profile.is_maker && (
                  <div
                    className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#ff6154] text-white flex items-center justify-center shadow-md border-2 border-[#1b1c20]"
                    title="IndiHunt Maker"
                  >
                    <BadgeCheck className="w-4 h-4" />
                  </div>
                )}
              </div>

              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    {displayName}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#ff6154]/20 text-[#ff6154] text-xs font-bold uppercase tracking-wide border border-[#ff6154]/30">
                    {profile.is_maker ? 'Maker' : 'Member'}
                  </span>
                  {badges.map((badge) => (
                    <span
                      key={badge}
                      className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-xs font-semibold flex items-center gap-1 border border-amber-500/30"
                    >
                      <Sparkles className="w-3 h-3" />
                      {badge}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-slate-400 text-xs">
                  <span className="text-slate-200 font-medium font-mono">@{displayHandle}</span>
                  {profile.created_at && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        Joined{' '}
                        {new Date(profile.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </>
                  )}
                  {profile.location && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1.5 text-teal-400">
                        <MapPin className="w-3.5 h-3.5" />
                        {profile.location}
                      </span>
                    </>
                  )}
                </div>

                {headline && (
                  <p className="text-slate-200 text-xs sm:text-sm max-w-2xl leading-relaxed pt-1">
                    {headline}
                  </p>
                )}
                {bio && (
                  <p className="text-slate-400 text-xs max-w-2xl leading-relaxed pt-0.5 whitespace-pre-line">
                    {bio}
                  </p>
                )}

                {/* Social Channels Pills */}
                <div className="flex flex-wrap items-center gap-2 pt-1.5">
                  {githubUrl && (
                    <a
                      href={formatSocialUrl(githubUrl, 'https://github.com/')}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141518] hover:bg-[#22252d] text-xs text-slate-300 hover:text-white border border-zinc-800 transition-colors"
                    >
                      <Code2 className="w-3.5 h-3.5 text-white" />
                      <span>GitHub</span>
                    </a>
                  )}

                  {twitterUrl && (
                    <a
                      href={formatSocialUrl(twitterUrl, 'https://x.com/')}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141518] hover:bg-[#22252d] text-xs text-slate-300 hover:text-white border border-zinc-800 transition-colors"
                    >
                      <AtSign className="w-3.5 h-3.5 text-sky-400" />
                      <span>X (Twitter)</span>
                    </a>
                  )}

                  {linkedinUrl && (
                    <a
                      href={formatSocialUrl(linkedinUrl, 'https://linkedin.com/in/')}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141518] hover:bg-[#22252d] text-xs text-slate-300 hover:text-white border border-zinc-800 transition-colors"
                    >
                      <Briefcase className="w-3.5 h-3.5 text-blue-400" />
                      <span>LinkedIn</span>
                    </a>
                  )}

                  {websiteUrl && (
                    <a
                      href={formatSocialUrl(websiteUrl, 'https://')}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141518] hover:bg-[#22252d] text-xs text-slate-300 hover:text-white border border-zinc-800 transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Website</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Streak & Followers Box */}
            <div className="flex items-center gap-4 bg-[#141518] p-4 rounded-2xl border border-zinc-800 shadow-inner w-full lg:w-auto justify-between lg:justify-end shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#ff6154]/20 text-[#ff6154] flex items-center justify-center font-bold">
                  <Zap className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-lg font-extrabold text-white">
                    {stats.streakDays ?? 0} {(stats.streakDays ?? 0) === 1 ? 'Day' : 'Days'}
                  </div>
                  <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                    Maker Streak
                  </div>
                </div>
              </div>
              <div className="h-8 w-px bg-zinc-800" />
              <div className="text-right">
                <div className="text-sm font-bold text-white flex items-center justify-end gap-1">
                  <Users className="w-3.5 h-3.5 text-teal-400" />
                  {stats.followersCount ?? 0} followers
                </div>
                <div className="text-xs text-slate-400">
                  {stats.followingCount ?? 0} following
                </div>
              </div>
            </div>
          </div>

          {/* 4 Segmented Real Telemetry Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 pt-6 border-t border-zinc-800/80">
            <div className="p-4 rounded-2xl bg-[#141518] border border-zinc-800 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">Upvotes Earned</span>
                <ArrowUp className="w-4 h-4 text-[#ff6154]" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {(stats.totalUpvotesEarned ?? 0).toLocaleString()}
              </div>
              <span className="text-[11px] text-slate-400 pt-1">
                Across {stats.launchedCount ?? 0} {(stats.launchedCount ?? 0) === 1 ? 'launch' : 'launches'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#141518] border border-zinc-800 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">Launched</span>
                <Rocket className="w-4 h-4 text-teal-400" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {stats.launchedCount ?? 0}
              </div>
              <span className="text-[11px] text-slate-400 pt-1 flex items-center gap-1">
                <Eye className="w-3 h-3" /> {(stats.totalViews ?? 0).toLocaleString()} total views
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#141518] border border-zinc-800 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">Karma Points</span>
                <Award className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {(stats.karmaPoints ?? 0).toLocaleString()}
              </div>
              <span className="text-[11px] text-slate-400 pt-1">
                IndiHunt Reputation
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#141518] border border-zinc-800 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">Community</span>
                <MessageSquare className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {stats.upvotedCount ?? 0}
              </div>
              <span className="text-[11px] text-slate-400 pt-1">
                Upvoted • {stats.commentsWrittenCount ?? 0} comments
              </span>
            </div>
          </div>
        </div>

        {/* SECTION 2: Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#1b1c20] border border-zinc-800 shadow-inner">
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'products'
                  ? 'bg-[#ff6154] text-white shadow-md shadow-[#ff6154]/25'
                  : 'text-slate-400 hover:text-white hover:bg-[#252830]'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Launched Products</span>
              <span className="px-2 py-0.5 rounded-full bg-black/40 text-[10px] text-white font-mono">
                {launchedProducts.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('upvoted')}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'upvoted'
                  ? 'bg-[#ff6154] text-white shadow-md shadow-[#ff6154]/25'
                  : 'text-slate-400 hover:text-white hover:bg-[#252830]'
              }`}
            >
              <Heart className="w-4 h-4" />
              <span>Upvoted Products</span>
              <span className="px-2 py-0.5 rounded-full bg-black/40 text-[10px] text-white font-mono">
                {upvotedProducts.length}
              </span>
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-slate-400 text-xs">
            <span>Viewing IndiHunt profile of</span>
            <strong className="text-white font-mono">@{displayHandle}</strong>
          </div>
        </div>

        {/* TAB 1: Real Launched Products */}
        {activeTab === 'products' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {launchedProducts.length > 0 ? (
              launchedProducts.map((p) => (
                <div
                  key={p.id}
                  className="p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-xl space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800">
                    <div className="flex items-center gap-4 min-w-0">
                      {p.logo_url ? (
                        <img
                          src={p.logo_url}
                          alt={p.name}
                          className="w-16 h-16 rounded-2xl object-cover border border-zinc-700 shrink-0 bg-[#141518]"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-2xl bg-orange-600 text-white font-black text-2xl flex items-center justify-center shrink-0">
                          {(p.name || 'P').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/product/${p.slug || p.id}`}
                            className="text-lg sm:text-xl font-bold text-white hover:text-orange-400 transition-colors"
                          >
                            {p.name}
                          </Link>
                          {p.status && (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-semibold uppercase border border-emerald-500/30">
                              {p.status}
                            </span>
                          )}
                          {p.pricing_type && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#ff6154]/15 text-[#ff6154] text-[11px] font-semibold capitalize border border-[#ff6154]/30">
                              {p.pricing_type}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-400">{p.tagline}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#141518] text-xs font-bold font-mono text-white border border-zinc-800">
                        <ArrowUp className="w-4 h-4 text-[#ff6154]" />
                        <span>{p.upvotes_count || 0}</span>
                      </div>

                      <Link
                        to={`/product/${p.slug || p.id}`}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#141518] hover:bg-[#22252d] font-mono text-xs text-white border border-zinc-800 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4 text-slate-400" />
                        <span>{p.comments_count || 0}</span>
                      </Link>

                      {p.website_url && (
                        <a
                          href={p.website_url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-xl bg-[#252830] hover:bg-[#303540] text-slate-300 hover:text-white border border-zinc-700/60 transition-colors"
                          title="Visit Website"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>

                  {p.description && (
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                      {p.description}
                    </p>
                  )}

                  {Array.isArray(p.screenshots) && p.screenshots.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                      {p.screenshots.slice(0, 3).map((src: string, idx: number) => (
                        <Link
                          key={idx}
                          to={`/product/${p.slug || p.id}`}
                          className="rounded-2xl overflow-hidden bg-[#141518] aspect-video border border-zinc-800 group"
                        >
                          <img
                            src={src}
                            alt={`${p.name} screenshot ${idx + 1}`}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                          />
                        </Link>
                      ))}
                    </div>
                  )}

                  {Array.isArray(p.tags) && p.tags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {p.tags.map((tag: string) => (
                        <span
                          key={tag}
                          className="px-3 py-1 rounded-xl bg-[#141518] border border-zinc-800 text-slate-300 text-xs font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="p-12 rounded-3xl bg-[#1b1c20] border border-dashed border-zinc-800 text-center space-y-2">
                <Flame className="w-8 h-8 text-zinc-600 mx-auto" />
                <p className="text-sm font-semibold text-zinc-300">No launched products yet</p>
                <p className="text-xs text-zinc-500">
                  @{displayHandle} hasn&apos;t launched any products on IndiHunt yet.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Real Upvoted Products */}
        {activeTab === 'upvoted' && (
          <div className="p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-lg space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-bold text-white">
                Products Upvoted by {displayName}
              </h3>
              <span className="text-xs text-slate-400 font-mono">{upvotedProducts.length} products</span>
            </div>

            {upvotedProducts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {upvotedProducts.map((up) => (
                  <Link
                    key={up.id}
                    to={`/product/${up.slug || up.id}`}
                    className="p-4 rounded-2xl bg-[#141518] border border-zinc-800 hover:border-zinc-600 flex items-center justify-between gap-4 transition group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {up.logo_url ? (
                        <img
                          src={up.logo_url}
                          alt={up.name}
                          className="w-10 h-10 rounded-xl object-cover border border-zinc-700 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-orange-600/20 text-orange-400 flex items-center justify-center font-bold shrink-0">
                          {(up.name || 'P').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm text-white font-bold group-hover:text-orange-400 transition-colors truncate">
                          {up.name}
                        </div>
                        <div className="text-xs text-slate-400 truncate">{up.tagline}</div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#ff6154]/15 text-[#ff6154] text-xs font-mono font-semibold flex items-center gap-1 shrink-0 border border-[#ff6154]/30">
                      <ArrowUp className="w-3.5 h-3.5" />
                      {up.upvotes_count || 0}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-2xl">
                No upvoted products recorded yet.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
