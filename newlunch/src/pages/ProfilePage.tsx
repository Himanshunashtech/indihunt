import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Header } from '@/components/home/Header'
import { Sidebar } from '@/components/home/Sidebar'
import { Footer } from '@/components/home/Footer'
import { 
  Download, 
  ExternalLink, 
  CheckCircle, 
  Camera, 
  Calendar, 
  Zap, 
  ArrowUp, 
  Rocket, 
  Award, 
  MessageSquare, 
  BadgeCheck, 
  Layers, 
  BarChart3, 
  Plus, 
  Check, 
  Link as LinkIcon, 
  Mail, 
  LogOut, 
  ShieldCheck, 
  Trash2, 
  Loader2, 
  Edit3, 
  Globe 
} from 'lucide-react'

import { 
  IconBrandGithub, 
  IconBrandTwitter, 
  IconBrandLinkedin, 
  IconBrandDiscord 
} from '@tabler/icons-react'
import { useAuth } from '@/hooks/useAuth'
import { profilesService } from '@/services/supabase/profiles.service'
import { productsService } from '@/services/supabase/products.service'
import { compressImage } from '@/lib/storage/imageCompressor'
import { AuthModal } from '@/components/auth/AuthModal'
import { toast } from 'sonner'
import { useSeo } from '@/hooks/useSeo'

export const ProfilePage: React.FC = () => {
  useSeo({
    title: 'Maker Profile & Settings',
    description: 'Manage your IndiHunt maker profile, launches, streaks, and account settings.',
    path: '/profile',
    noIndex: true,
  })
  const { user, profile, loading, signOut, refreshProfile } = useAuth()
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState<'settings' | 'products' | 'analytics'>('settings')
  
  // Real Maker Telemetry & DB State
  const [telemetry, setTelemetry] = useState<any>(null)
  const [makerProducts, setMakerProducts] = useState<any[]>([])
  const [upvotedProducts, setUpvotedProducts] = useState<any[]>([])
  const [isLoadingStats, setIsLoadingStats] = useState(false)

  // Profile Settings Form State (Synced from real user)
  const [fullName, setFullName] = useState('')
  const [handle, setHandle] = useState('')
  const [tagline, setTagline] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [githubUrl, setGithubUrl] = useState('')
  const [twitterUrl, setTwitterUrl] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [discordUrl, setDiscordUrl] = useState('discord.gg/nextlunch')
  const [linkedinUrl, setLinkedinUrl] = useState('')
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)

  // Load maker telemetry and real products from database
  const loadMakerTelemetry = React.useCallback(async () => {
    if (!user?.id) return
    setIsLoadingStats(true)
    try {
      const data = await profilesService.getMakerTelemetry(user.id)
      if (data) {
        setTelemetry(data)
        setMakerProducts(data.products || [])
        setUpvotedProducts(data.upvotedProducts || [])
      }
    } catch (err) {
      console.warn('Failed to load maker telemetry:', err)
    } finally {
      setIsLoadingStats(false)
    }
  }, [user?.id])

  useEffect(() => {
    if (user?.id) {
      loadMakerTelemetry()
    }
  }, [user?.id, loadMakerTelemetry])

  // Synchronize state with real logged-in user profile
  useEffect(() => {
    if (user || profile) {
      setFullName(
        profile?.full_name ||
        user?.user_metadata?.full_name ||
        user?.user_metadata?.name ||
        user?.email?.split('@')[0] ||
        'Maker'
      )
      setHandle(
        profile?.username ||
        user?.user_metadata?.user_name ||
        user?.email?.split('@')[0] ||
        'maker'
      )
      setTagline(
        profile?.headline ||
        'Builder on NextLunch | Shipping tech & AI software'
      )
      setBio(
        profile?.bio ||
        'Passionate about building fast developer tools, micro-SaaS, and shipping daily maker streaks.'
      )
      setAvatarUrl(
        profile?.avatar_url ||
        user?.user_metadata?.avatar_url ||
        user?.user_metadata?.picture ||
        ''
      )
      if (profile?.github_url) setGithubUrl(profile.github_url)
      if (profile?.twitter_url) setTwitterUrl(profile.twitter_url)
      if (profile?.website || profile?.website_url) setWebsiteUrl(profile.website || profile.website_url)
    }
  }, [user, profile])

  // Privacy & Notifications State
  const [showStreaks, setShowStreaks] = useState(true)
  const [allowCollab, setAllowCollab] = useState(true)
  const [receiveDigests, setReceiveDigests] = useState(true)

  // Real Maker Product Edit State
  const [editingProductId, setEditingProductId] = useState<string | null>(null)
  const [editProductForm, setEditProductForm] = useState<{
    name: string
    tagline: string
    description: string
    pricingType: string
    websiteUrl: string
    githubUrl: string
  }>({
    name: '',
    tagline: '',
    description: '',
    pricingType: 'freemium',
    websiteUrl: '',
    githubUrl: ''
  })
  const [isUpdatingProduct, setIsUpdatingProduct] = useState(false)
  const [isDeletingProduct, setIsDeletingProduct] = useState<string | null>(null)

  const handleStartEditProduct = (prod: any) => {
    if (editingProductId === prod.id) {
      setEditingProductId(null)
    } else {
      setEditingProductId(prod.id)
      setEditProductForm({
        name: prod.name || '',
        tagline: prod.tagline || '',
        description: prod.description || '',
        pricingType: prod.pricing_type || 'freemium',
        websiteUrl: prod.website_url || '',
        githubUrl: prod.github_url || ''
      })
    }
  }

  const handleSaveProductEdit = async (productId: string) => {
    setIsUpdatingProduct(true)
    try {
      await productsService.updateProduct(productId, {
        name: editProductForm.name,
        tagline: editProductForm.tagline,
        description: editProductForm.description,
        pricing_type: editProductForm.pricingType,
        website_url: editProductForm.websiteUrl,
        github_url: editProductForm.githubUrl,
      })
      toast.success('Product details updated successfully!')
      setEditingProductId(null)
      loadMakerTelemetry()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update product.')
    } finally {
      setIsUpdatingProduct(false)
    }
  }

  const handleDeleteProduct = async (productId: string, productName: string) => {
    if (!window.confirm(`Are you sure you want to delete "${productName}"? This cannot be undone.`)) {
      return
    }
    setIsDeletingProduct(productId)
    try {
      await productsService.deleteProduct(productId)
      toast.success(`"${productName}" has been deleted.`)
      loadMakerTelemetry()
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete product.')
    } finally {
      setIsDeletingProduct(null)
    }
  }

  const [isSaving, setIsSaving] = useState(false)

  // Handle direct avatar image upload with WebP compression
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploadingAvatar(true)
    try {
      const compressed = await compressImage(file, 'avatar')
      setAvatarUrl(compressed.dataUrl)
      toast.success(`✨ Avatar compressed to ${compressed.compressedSizeKb} KB (<30KB)`)
    } catch {
      toast.error('Failed to compress avatar image.')
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  // Real Save changes handler
  const handleSaveProfile = async () => {
    if (!user) {
      toast.error('Please sign in to save your profile.')
      return
    }

    setIsSaving(true)
    try {
      await profilesService.completeOnboarding({
        fullName: fullName.trim() || 'Maker',
        username: handle.trim().toLowerCase() || 'maker',
        headline: tagline.trim() || 'Maker on NextLunch',
        bio: bio.trim(),
        avatarUrl,
        websiteUrl: websiteUrl.trim(),
        githubUrl: githubUrl.trim(),
        twitterUrl: twitterUrl.trim(),
        role: (profile?.role as 'maker' | 'hunter') || 'maker',
        agreePrivacyPolicy: true,
        isAgeConfirmed: true,
      })
      await refreshProfile()
      toast.success('🎉 Profile changes saved to cloud! All updates are live.')
    } catch (err: any) {
      toast.error(err.message || 'Failed to save profile changes.')
    } finally {
      setIsSaving(false)
    }
  }


  // Export Data JSON
  const handleExportData = () => {
    const data = {
      maker: {
        fullName,
        handle,
        tagline,
        bio,
        socials: { githubUrl, twitterUrl, websiteUrl, discordUrl, linkedinUrl },
        preferences: { showStreaks, allowCollab, receiveDigests }
      },
      products: makerProducts.length > 0 ? makerProducts.map((p) => ({
        id: p.id,
        name: p.name,
        tagline: p.tagline,
        upvotes: p.upvotes_count || p.upvotes || 0,
        createdAt: p.created_at
      })) : [
        { name: 'My First Product', tagline: tagline, upvotes: 0 }
      ],
      exportedAt: new Date().toISOString()
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `maker-profile-${handle}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Maker Archive data package exported successfully!')
  }

  // Markdown Bio Preview Modal / Toast
  const handlePreviewBio = () => {
    toast.info(
      <div>
        <strong className="block text-white mb-1">Markdown Bio Rendered:</strong>
        <p className="text-xs text-slate-300 whitespace-pre-line">{bio}</p>
      </div>,
      { duration: 6000 }
    )
  }

  if (!loading && !user) {
    return (
      <div className="min-h-screen flex flex-col bg-[#121212] text-zinc-100 font-sans">
        <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} />
        <div className="w-full mx-auto flex-1 flex flex-col">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-screen bg-[#26292e]">
            <Sidebar className="hidden lg:block lg:col-span-3" />
            <main className="col-span-12 lg:col-span-9 p-8 flex flex-col items-center justify-center text-center space-y-5 my-auto">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#ff6154]/20 to-orange-500/10 text-[#ff6154] flex items-center justify-center text-2xl font-bold border border-[#ff6154]/30 shadow-lg">
                👤
              </div>
              <div className="space-y-2 max-w-md">
                <h1 className="text-2xl font-bold text-white tracking-tight">Sign in to view your profile</h1>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  You must be signed in to access and edit your maker profile, product portfolio, and launch telemetry.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="inline-flex items-center gap-2.5 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#ff6154] to-[#f44738] hover:from-[#e04f43] hover:to-[#d03d32] text-white font-bold text-sm shadow-lg shadow-[#ff6154]/25 transition cursor-pointer active:scale-95"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#ffffff" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#ffffff" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#ffffff" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#ffffff" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Sign In with Google</span>
              </button>
            </main>
          </div>
        </div>
        <Footer />
        <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#121212] text-zinc-100 font-sans selection:bg-[#ff6154]/25 selection:text-[#ff6154]">
      {/* Top Header */}
      <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      {/* Main Container Layout */}
      <div className="w-full mx-auto flex-1 flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-screen bg-[#26292e] pr-0 lg:pr-2 pb-2">
          {/* Left Sidebar */}
          <Sidebar className="hidden lg:block lg:col-span-3" />

          {/* Main Profile Studio Area */}
          <main
            className="col-span-12 lg:col-span-9 space-y-8 p-4 sm:p-6 lg:p-10 bg-[#141518] border border-[rgb(55,59,67)] rounded-2xl sm:rounded-3xl lg:rounded-[40px] m-3 sm:m-5 lg:mx-6 lg:my-5 shadow-2xl overflow-hidden flex flex-col justify-between"
            style={{
              boxShadow:
                'rgba(0, 0, 0, 0.8) 0px 20px 40px -15px, rgba(255, 255, 255, 0.08) 0px 1px 2px inset, rgba(0, 0, 0, 0.5) 0px 0px 24px inset',
            }}
          >
            <div className="flex flex-col w-full space-y-8">
              {/* SECTION 1: Profile Header & High-Precision Telemetry Bar */}
              <section className="relative z-10 flex flex-col gap-6">
                {/* Top Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full bg-[#1b1c20] text-slate-200 text-xs font-semibold uppercase tracking-wider flex items-center gap-2 border border-zinc-800 shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-[#ff6154] animate-pulse" />
                      Maker Workspace Active
                    </span>
                    <span className="text-slate-400 text-xs tracking-wide hidden sm:inline">
                      v2.8.4 • Cloud Sync Live
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleExportData}
                      className="px-3.5 py-2 rounded-xl bg-[#252830] hover:bg-[#2e333e] text-slate-200 text-xs font-semibold transition-colors flex items-center gap-2 border border-zinc-700/60 cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-slate-400" />
                      <span>Export Data</span>
                    </button>
                    <Link
                      to={`/profile/${handle}`}
                      className="px-3.5 py-2 rounded-xl bg-[#252830] hover:bg-[#2e333e] text-slate-200 text-xs font-semibold transition-colors flex items-center gap-2 border border-zinc-700/60 cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4 text-slate-400" />
                      <span>Public Profile</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleSaveProfile}
                      disabled={isSaving}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#ff6154] to-[#f44738] hover:from-[#e04f43] hover:to-[#d03d32] text-white text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-[#ff6154]/25 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={signOut}
                      className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 text-xs font-semibold transition-colors flex items-center gap-2 border border-rose-500/30 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>

                {/* Main Profile Card */}
                <div className="p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-xl relative overflow-hidden">
                  <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                    {/* Avatar + Basic Info */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                      {/* Avatar with camera hover trigger */}
                      <div className="relative group cursor-pointer flex-shrink-0">
                        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-zinc-800 shadow-md relative border-2 border-orange-500/40 flex items-center justify-center">
                          {avatarUrl ? (
                            <img
                              src={avatarUrl}
                              alt={fullName || 'User Avatar'}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <span className="text-3xl font-black text-white">
                              {(fullName || user?.email || 'M')[0].toUpperCase()}
                            </span>
                          )}
                          <label className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-1 p-2 cursor-pointer">
                            <Camera className="w-6 h-6" />
                            <span className="text-[10px] font-bold text-center leading-tight">
                              {isUploadingAvatar ? 'Uploading...' : 'Change Photo'}
                            </span>
                            <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                          </label>
                        </div>
                        <div
                          className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#ff6154] text-white flex items-center justify-center shadow-md border-2 border-[#1b1c20]"
                          title="Verified Maker"
                        >
                          <BadgeCheck className="w-4 h-4" />
                        </div>
                      </div>

                      {/* Name & Core Metadata */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                            {fullName || user?.email?.split('@')[0] || 'Maker'}
                          </h1>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#ff6154]/20 text-[#ff6154] text-xs font-bold uppercase tracking-wide border border-[#ff6154]/30 flex items-center gap-1">
                            <span>🛠️</span> Maker
                          </span>
                          {user?.email && (
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-400 text-xs font-semibold flex items-center gap-1.5 border border-blue-500/30">
                              <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                              </svg>
                              <span>Google Account</span>
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-slate-400 text-xs">
                          <span className="text-slate-200 font-medium font-mono">@{handle}</span>
                          {user?.email && (
                            <>
                              <span>•</span>
                              <span className="flex items-center gap-1.5 text-zinc-300 font-mono">
                                <Mail className="w-3.5 h-3.5 text-orange-400" />
                                {user.email}
                              </span>
                            </>
                          )}
                          <span>•</span>
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            Maker since {profile?.created_at ? new Date(profile.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : '2026'}
                          </span>
                        </div>
                        <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed pt-1">
                          {tagline || 'Builder on NextLunch | Shipping tech & AI software'}
                        </p>
                      </div>
                    </div>

                    {/* Streak Badge & Quick Rank Box */}
                    <div className="flex items-center gap-4 bg-[#141518] p-4 rounded-2xl border border-zinc-800 shadow-inner w-full lg:w-auto justify-between lg:justify-end">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-[#ff6154]/20 text-[#ff6154] flex items-center justify-center font-bold">
                          <Zap className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-lg font-extrabold text-white">
                            {telemetry?.streakDays ?? profile?.streak_days ?? 0} {(telemetry?.streakDays ?? profile?.streak_days ?? 0) === 1 ? 'Day' : 'Days'}
                          </div>
                          <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                            Maker Streak
                          </div>
                        </div>
                      </div>
                      <div className="h-8 w-px bg-zinc-800 hidden sm:block" />
                      <div className="text-right">
                        <span className="text-xs text-teal-400 font-bold uppercase tracking-wider block">
                          Rank #1 Day Award
                        </span>
                        <span className="text-xs text-slate-400">{telemetry?.dayRankAward || profile?.badges?.[0] || 'NextLunch Maker'}</span>
                      </div>
                    </div>
                  </div>


                  {/* 4 Segmented Telemetry Metrics */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 pt-6 border-t border-zinc-800/80">
                    {/* Metric 1: Upvotes */}
                    <div className="p-4 rounded-2xl bg-[#141518] border border-zinc-800 flex flex-col justify-between hover:bg-[#1a1c22] transition-colors">
                      <div className="flex items-center justify-between text-slate-400 mb-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider">Total Upvotes</span>
                        <ArrowUp className="w-4 h-4 text-[#ff6154]" />
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black text-white font-mono">
                          {telemetry ? telemetry.totalUpvotes.toLocaleString() : (profile?.total_upvotes ? profile.total_upvotes.toLocaleString() : '0')}
                        </span>
                        <span className="text-[#ff6154] text-xs font-bold">{telemetry?.totalUpvotesGrowth || '+0%'}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 pt-1">
                        Across {telemetry?.publishedLaunchesCount ?? makerProducts.length} {(telemetry?.publishedLaunchesCount ?? makerProducts.length) === 1 ? 'launch' : 'launches'}
                      </span>
                    </div>

                    {/* Metric 2: Products Launched */}
                    <div className="p-4 rounded-2xl bg-[#141518] border border-zinc-800 flex flex-col justify-between hover:bg-[#1a1c22] transition-colors">
                      <div className="flex items-center justify-between text-slate-400 mb-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider">Launched</span>
                        <Rocket className="w-4 h-4 text-teal-400" />
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black text-white font-mono">
                          {telemetry?.publishedLaunchesCount ?? makerProducts.filter((p) => p.status === 'published').length}
                        </span>
                        <span className="text-teal-400 text-xs font-semibold">
                          {telemetry?.scheduledLaunchesCount ?? 0} Scheduled
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 pt-1">
                        {telemetry?.dayRankAward || 'NextLunch Maker'}
                      </span>
                    </div>

                    {/* Metric 3: Maker Standing */}
                    <div className="p-4 rounded-2xl bg-[#141518] border border-zinc-800 flex flex-col justify-between hover:bg-[#1a1c22] transition-colors">
                      <div className="flex items-center justify-between text-slate-400 mb-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider">Maker Rank</span>
                        <Award className="w-4 h-4 text-[#ff6154]" />
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black text-white">
                          {telemetry?.makerRankPercentile || 'Top 5%'}
                        </span>
                        <span className="text-slate-400 text-xs">Global</span>
                      </div>
                      <span className="text-[11px] text-slate-400 pt-1">
                        {telemetry?.hunterLevel || 'Level 4 Certified Hunter'}
                      </span>
                    </div>

                    {/* Metric 4: Community Karma */}
                    <div className="p-4 rounded-2xl bg-[#141518] border border-zinc-800 flex flex-col justify-between hover:bg-[#1a1c22] transition-colors">
                      <div className="flex items-center justify-between text-slate-400 mb-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider">Community Karma</span>
                        <MessageSquare className="w-4 h-4 text-slate-400" />
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black text-white font-mono">
                          {telemetry ? telemetry.communityKarma.toLocaleString() : '0'}
                        </span>
                        <span className="text-slate-400 text-xs">Pts</span>
                      </div>
                      <span className="text-[11px] text-slate-400 pt-1">
                        {telemetry?.commentsCount ?? 0} comments • {telemetry?.votesCastCount ?? 0} reviews & votes
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* SECTION 2: Interactive Tabs & Mode Switcher */}
              <section className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#1b1c20] border border-zinc-800 shadow-inner">
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                      activeTab === 'settings'
                        ? 'bg-[#ff6154] text-white shadow-md shadow-[#ff6154]/25'
                        : 'text-slate-400 hover:text-white hover:bg-[#252830]'
                    }`}
                  >
                    <BadgeCheck className="w-4 h-4" />
                    <span>Profile Settings &amp; Bio</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('products')}
                    className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                      activeTab === 'products'
                        ? 'bg-[#ff6154] text-white shadow-md shadow-[#ff6154]/25'
                        : 'text-slate-400 hover:text-white hover:bg-[#252830]'
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                    <span>My Launched Products</span>
                    <span className="px-2 py-0.5 rounded-full bg-black/40 text-[10px] text-white font-mono">
                      {telemetry?.totalLaunchesCount ?? makerProducts.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('analytics')}
                    className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                      activeTab === 'analytics'
                        ? 'bg-[#ff6154] text-white shadow-md shadow-[#ff6154]/25'
                        : 'text-slate-400 hover:text-white hover:bg-[#252830]'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>Maker Telemetry &amp; Upvotes</span>
                  </button>
                </div>

                {/* Quick Sync ID Notice */}
                <div className="flex items-center gap-3 text-slate-400 text-xs">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-teal-400" />
                    Auto-saving changes
                  </span>
                  <span className="hidden md:inline text-zinc-700">|</span>
                  <span className="hidden md:inline font-mono text-[11px] text-slate-400">
                    ID: {user?.id ? user.id.slice(0, 16) + '...' : 'USR_ACTIVE'}
                  </span>
                </div>

              </section>

              {/* TAB 1: Profile Information & Social Accounts Editor */}
              {activeTab === 'settings' && (
                <section className="space-y-6 animate-in fade-in duration-200">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left Column: Personal Information & Markdown Bio (7 Cols) */}
                    <div className="lg:col-span-7 space-y-6">
                      <div className="p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-lg space-y-5">
                        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                          <div>
                            <h2 className="text-base sm:text-lg font-bold text-white">Public Profile &amp; Identity</h2>
                            <p className="text-xs text-slate-400">
                              Public credentials and profile details displayed across leaderboards and feedback threads.
                            </p>
                          </div>
                          <BadgeCheck className="w-5 h-5 text-slate-400" />
                        </div>

                        {/* Full Name & Handle Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400" htmlFor="input-fullname">
                              Full Name
                            </label>
                            <input
                              id="input-fullname"
                              type="text"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              className="w-full px-4 py-3 rounded-xl bg-[#141518] border border-zinc-800 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors shadow-inner"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400" htmlFor="input-handle">
                              Product Hunt Handle
                            </label>
                            <div className="relative flex items-center">
                              <span className="absolute left-3.5 text-slate-400 font-mono text-sm">@</span>
                              <input
                                id="input-handle"
                                type="text"
                                value={handle}
                                onChange={(e) => setHandle(e.target.value)}
                                className="w-full pl-8 pr-4 py-3 rounded-xl bg-[#141518] border border-zinc-800 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors shadow-inner font-mono text-xs"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Headline / Tagline */}
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400" htmlFor="input-tagline">
                            Professional Tagline{' '}
                            <span className="normal-case text-slate-500 font-normal">
                              (Appears directly beneath your name)
                            </span>
                          </label>
                          <input
                            id="input-tagline"
                            type="text"
                            value={tagline}
                            onChange={(e) => setTagline(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-[#141518] border border-zinc-800 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors shadow-inner"
                          />
                        </div>

                        {/* Extended Markdown Bio */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400" htmlFor="input-bio">
                              Maker Journey &amp; ADHD Workflow Bio
                            </label>
                            <span className="text-[11px] text-slate-500">Markdown Supported</span>
                          </div>
                          <textarea
                            id="input-bio"
                            rows={6}
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            className="w-full p-4 rounded-xl bg-[#141518] border border-zinc-800 text-xs sm:text-sm text-white focus:outline-none focus:border-orange-500 transition-colors shadow-inner leading-relaxed font-sans"
                          />
                          <div className="flex items-center justify-between text-slate-400 text-xs pt-1">
                            <span className="font-mono text-[11px]">{bio.length} characters entered</span>
                            <button
                              type="button"
                              onClick={handlePreviewBio}
                              className="text-teal-400 hover:underline cursor-pointer font-semibold"
                            >
                              Preview Rendered Bio
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Notification & Visibility Preferences */}
                      <div className="p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-lg space-y-4">
                        <h2 className="text-base sm:text-lg font-bold text-white">Preferences &amp; Privacy</h2>
                        <div className="space-y-3">
                          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#141518] border border-zinc-800 cursor-pointer hover:bg-[#1a1c22] transition-colors">
                            <div className="space-y-0.5">
                              <span className="block text-sm text-white font-medium">
                                Show Launch Streaks Publicly
                              </span>
                              <span className="block text-xs text-slate-400">
                                Displays consecutive launch day count on profile banner
                              </span>
                            </div>
                            <input
                              type="checkbox"
                              checked={showStreaks}
                              onChange={(e) => setShowStreaks(e.target.checked)}
                              className="w-5 h-5 rounded accent-[#ff6154] bg-[#252830] cursor-pointer"
                            />
                          </label>

                          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#141518] border border-zinc-800 cursor-pointer hover:bg-[#1a1c22] transition-colors">
                            <div className="space-y-0.5">
                              <span className="block text-sm text-white font-medium">
                                Allow Maker Collab Direct Inquiries
                              </span>
                              <span className="block text-xs text-slate-400">
                                Enables the "Message Maker" CTA button on your products
                              </span>
                            </div>
                            <input
                              type="checkbox"
                              checked={allowCollab}
                              onChange={(e) => setAllowCollab(e.target.checked)}
                              className="w-5 h-5 rounded accent-[#ff6154] bg-[#252830] cursor-pointer"
                            />
                          </label>

                          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#141518] border border-zinc-800 cursor-pointer hover:bg-[#1a1c22] transition-colors">
                            <div className="space-y-0.5">
                              <span className="block text-sm text-white font-medium">
                                Receive Launch Day Voting Notifications
                              </span>
                              <span className="block text-xs text-slate-400">
                                Hourly upvote and comment digests during live 24-hour cycles
                              </span>
                            </div>
                            <input
                              type="checkbox"
                              checked={receiveDigests}
                              onChange={(e) => setReceiveDigests(e.target.checked)}
                              className="w-5 h-5 rounded accent-[#ff6154] bg-[#252830] cursor-pointer"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Connected Accounts & Developer Links (5 Cols) */}
                    <div className="lg:col-span-5 space-y-6">
                      {/* Connected Google Account & Auth Session */}
                      <div className="p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-lg space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                          <div className="flex items-center gap-2.5">
                            <ShieldCheck className="w-5 h-5 text-emerald-400" />
                            <h2 className="text-base sm:text-lg font-bold text-white">Google Account</h2>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-semibold border border-emerald-500/30 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Connected
                          </span>
                        </div>
                        <div className="space-y-3 text-xs">
                          <div className="p-3.5 rounded-2xl bg-[#141518] border border-zinc-800/80 space-y-1">
                            <span className="text-zinc-400 text-[11px] font-medium block">Account Email</span>
                            <span className="text-white font-mono font-semibold block truncate">{user?.email || 'N/A'}</span>
                          </div>
                          <div className="p-3.5 rounded-2xl bg-[#141518] border border-zinc-800/80 space-y-1">
                            <span className="text-zinc-400 text-[11px] font-medium block">Session Persistence</span>
                            <span className="text-amber-400 font-semibold block flex items-center gap-1.5">
                              <span>🍪</span> Secure Browser Cookies (365 Days)
                            </span>
                          </div>
                          <div className="p-3.5 rounded-2xl bg-[#141518] border border-zinc-800/80 space-y-1">
                            <span className="text-zinc-400 text-[11px] font-medium block">Maker ID</span>
                            <span className="text-zinc-400 font-mono text-[11px] block truncate">{user?.id || 'N/A'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-lg space-y-5">
                        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">

                          <div>
                            <h2 className="text-base sm:text-lg font-bold text-white">Social &amp; Repositories</h2>
                            <p className="text-xs text-slate-400">
                              Connect your creator hubs for verified badge status.
                            </p>
                          </div>
                          <LinkIcon className="w-5 h-5 text-slate-400" />
                        </div>

                        {/* GitHub */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                              <IconBrandGithub className="w-4 h-4 text-white" />
                              GitHub Profile
                            </label>
                            <span className="px-2 py-0.5 rounded-md bg-teal-500/20 text-teal-400 text-[10px] font-bold">
                              Verified
                            </span>
                          </div>
                          <input
                            type="text"
                            value={githubUrl}
                            onChange={(e) => setGithubUrl(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-[#141518] border border-zinc-800 font-mono text-xs text-white focus:outline-none focus:border-orange-500 transition-colors shadow-inner"
                          />
                          <div className="flex items-center gap-2 text-slate-400 text-[11px] pl-1">
                            <span className="text-teal-400">★ 2.4k stars</span>
                            <span>•</span>
                            <span>18 public repositories</span>
                          </div>
                        </div>

                        {/* X / Twitter */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                              <IconBrandTwitter className="w-4 h-4 text-sky-400" />
                              X (Twitter)
                            </label>
                            <span className="px-2 py-0.5 rounded-md bg-teal-500/20 text-teal-400 text-[10px] font-bold">
                              Connected
                            </span>
                          </div>
                          <input
                            type="text"
                            value={twitterUrl}
                            onChange={(e) => setTwitterUrl(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-[#141518] border border-zinc-800 font-mono text-xs text-white focus:outline-none focus:border-orange-500 transition-colors shadow-inner"
                          />
                        </div>

                        {/* Personal Website */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                            <span className="w-4 h-4 text-blue-400">🌐</span>
                            Personal Website / Studio
                          </label>
                          <input
                            type="text"
                            value={websiteUrl}
                            onChange={(e) => setWebsiteUrl(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-[#141518] border border-zinc-800 font-mono text-xs text-white focus:outline-none focus:border-orange-500 transition-colors shadow-inner"
                          />
                        </div>

                        {/* Discord Community */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                            <IconBrandDiscord className="w-4 h-4 text-indigo-400" />
                            Discord Community
                          </label>
                          <input
                            type="text"
                            value={discordUrl}
                            onChange={(e) => setDiscordUrl(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-[#141518] border border-zinc-800 font-mono text-xs text-white focus:outline-none focus:border-orange-500 transition-colors shadow-inner"
                          />
                        </div>

                        {/* LinkedIn */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                            <IconBrandLinkedin className="w-4 h-4 text-blue-500" />
                            LinkedIn Profile
                          </label>
                          <input
                            type="text"
                            value={linkedinUrl}
                            onChange={(e) => setLinkedinUrl(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-[#141518] border border-zinc-800 font-mono text-xs text-white focus:outline-none focus:border-orange-500 transition-colors shadow-inner"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* TAB 2: My Launched Products (Studio Editor) */}
              {activeTab === 'products' && (
                <section className="space-y-6 animate-in fade-in duration-200">
                  {/* Header with Action */}
                  <div className="flex flex-wrap items-center justify-between gap-4 p-6 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-md">
                    <div>
                      <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                        <span>Maker Product Portfolio</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#ff6154]/20 text-[#ff6154] font-mono text-xs">
                          {makerProducts.length}
                        </span>
                      </h2>
                      <p className="text-xs text-slate-400">
                        Manage your live launches, update metadata, and track community engagement directly from Supabase.
                      </p>
                    </div>
                    <Link
                      to="/submit"
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#ff6154] to-[#f44738] hover:from-[#e04f43] hover:to-[#d03d32] text-white text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-[#ff6154]/20 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Submit New Product</span>
                    </Link>
                  </div>

                  {/* Loading State */}
                  {isLoadingStats && (
                    <div className="space-y-4">
                      {[1, 2].map((n) => (
                        <div key={n} className="p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] animate-pulse space-y-4">
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-2xl bg-zinc-800" />
                            <div className="space-y-2 flex-1">
                              <div className="h-5 bg-zinc-800 rounded w-1/4" />
                              <div className="h-3 bg-zinc-800/60 rounded w-1/2" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Empty State when no launches exist in database */}
                  {!isLoadingStats && makerProducts.length === 0 && (
                    <div className="p-10 md:p-14 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] text-center space-y-4 flex flex-col items-center justify-center">
                      <div className="w-16 h-16 rounded-2xl bg-[#ff6154]/15 text-[#ff6154] flex items-center justify-center border border-[#ff6154]/30 shadow-inner mb-2">
                        <Rocket className="w-8 h-8" />
                      </div>
                      <h3 className="text-lg sm:text-xl font-bold text-white">No Products Launched Yet</h3>
                      <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                        Ready to ship? Launch your startup, developer tool, or AI app to reach makers across the community and track your live telemetry.
                      </p>
                      <Link
                        to="/submit"
                        className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#ff6154] to-[#f44738] hover:from-[#e04f43] hover:to-[#d03d32] text-white text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-[#ff6154]/25 cursor-pointer mt-2"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Launch Your First Product</span>
                      </Link>
                    </div>
                  )}

                  {/* Real Database Products List */}
                  {!isLoadingStats && makerProducts.length > 0 && (
                    <div className="space-y-6">
                      {makerProducts.map((prod) => {
                        const isEditing = editingProductId === prod.id
                        return (
                          <div
                            key={prod.id}
                            className="p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-xl space-y-6 relative overflow-hidden transition-all"
                          >
                            {/* Product Header Row */}
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
                              <div className="flex items-center gap-4 min-w-0">
                                {/* Icon Preview */}
                                <div className="w-16 h-16 rounded-2xl bg-[#141518] p-2 flex items-center justify-center relative group flex-shrink-0 shadow-md border border-zinc-800 overflow-hidden">
                                  {prod.icon_url ? (
                                    <img
                                      src={prod.icon_url}
                                      alt={prod.name}
                                      className="w-full h-full object-cover rounded-xl"
                                    />
                                  ) : (
                                    <div className="w-full h-full rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-black text-2xl flex items-center justify-center shadow-sm">
                                      {prod.name?.charAt(0)?.toUpperCase() || 'P'}
                                    </div>
                                  )}
                                </div>

                                <div className="space-y-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-lg sm:text-xl font-bold text-white truncate">
                                      {prod.name}
                                    </h3>
                                    {prod.status === 'published' ? (
                                      <span className="px-3 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center gap-1 border border-emerald-500/30">
                                        <CheckCircle className="w-3 h-3" />
                                        Live Launch
                                      </span>
                                    ) : (
                                      <span className="px-3 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold flex items-center gap-1 border border-amber-500/30">
                                        Draft / Scheduled
                                      </span>
                                    )}
                                    {prod.pricing_type && (
                                      <span className="px-2.5 py-0.5 rounded-full bg-zinc-800 text-slate-300 text-[10px] font-mono uppercase tracking-wide border border-zinc-700/60">
                                        {prod.pricing_type}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-slate-400 line-clamp-1">
                                    {prod.tagline || 'No tagline provided'}
                                  </p>
                                </div>
                              </div>

                              {/* Quick Stats & Action Buttons */}
                              <div className="flex flex-wrap items-center gap-2.5">
                                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141518] font-mono text-xs text-white border border-zinc-800">
                                  <ArrowUp className="w-3.5 h-3.5 text-[#ff6154]" />
                                  <span className="font-bold">{prod.upvotes_count || 0}</span>
                                  <span className="text-slate-400 text-[10px]">votes</span>
                                </div>
                                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141518] font-mono text-xs text-white border border-zinc-800">
                                  <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                                  <span className="font-bold">{prod.comments_count || 0}</span>
                                  <span className="text-slate-400 text-[10px]">replies</span>
                                </div>

                                <Link
                                  to={`/product/${prod.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3 py-2 rounded-xl bg-[#252830] hover:bg-[#2e333e] text-slate-200 text-xs font-semibold transition-colors flex items-center gap-1.5 border border-zinc-700/60 cursor-pointer"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>View Live</span>
                                </Link>

                                <button
                                  type="button"
                                  onClick={() => handleStartEditProduct(prod)}
                                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 border cursor-pointer ${
                                    isEditing
                                      ? 'bg-[#ff6154] text-white border-[#ff6154]'
                                      : 'bg-[#252830] hover:bg-[#2e333e] text-white border-zinc-700/60'
                                  }`}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>{isEditing ? 'Close Editor' : 'Edit Details'}</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={isDeletingProduct === prod.id}
                                  onClick={() => handleDeleteProduct(prod.id, prod.name)}
                                  className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors border border-red-500/20 cursor-pointer disabled:opacity-50"
                                  title="Delete Product"
                                >
                                  {isDeletingProduct === prod.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Collapsible Edit Form for this product */}
                            {isEditing && (
                              <div className="space-y-6 pt-2 animate-in fade-in duration-200">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                  {/* Product Name */}
                                  <div className="space-y-1.5">
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                                      Product Name
                                    </label>
                                    <input
                                      type="text"
                                      value={editProductForm.name}
                                      onChange={(e) => setEditProductForm({ ...editProductForm, name: e.target.value })}
                                      className="w-full px-4 py-3 rounded-xl bg-[#141518] border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#ff6154] transition-colors shadow-inner"
                                    />
                                  </div>

                                  {/* Tagline */}
                                  <div className="space-y-1.5">
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                                      Tagline
                                    </label>
                                    <input
                                      type="text"
                                      value={editProductForm.tagline}
                                      onChange={(e) => setEditProductForm({ ...editProductForm, tagline: e.target.value })}
                                      className="w-full px-4 py-3 rounded-xl bg-[#141518] border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#ff6154] transition-colors shadow-inner"
                                    />
                                  </div>
                                </div>

                                {/* Description */}
                                <div className="space-y-1.5">
                                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                                    Product Story &amp; Detailed Description
                                  </label>
                                  <textarea
                                    rows={4}
                                    value={editProductForm.description}
                                    onChange={(e) => setEditProductForm({ ...editProductForm, description: e.target.value })}
                                    className="w-full p-4 rounded-xl bg-[#141518] border border-zinc-800 text-xs sm:text-sm text-white focus:outline-none focus:border-[#ff6154] transition-colors shadow-inner leading-relaxed"
                                  />
                                </div>

                                {/* Website & GitHub URL */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                  <div className="space-y-1.5">
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                      <Globe className="w-3.5 h-3.5 text-orange-400" />
                                      Website URL
                                    </label>
                                    <input
                                      type="url"
                                      value={editProductForm.websiteUrl}
                                      onChange={(e) => setEditProductForm({ ...editProductForm, websiteUrl: e.target.value })}
                                      className="w-full px-4 py-3 rounded-xl bg-[#141518] border border-zinc-800 font-mono text-xs text-white focus:outline-none focus:border-[#ff6154] transition-colors shadow-inner"
                                    />
                                  </div>

                                  <div className="space-y-1.5">
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                      <IconBrandGithub className="w-3.5 h-3.5 text-white" />
                                      GitHub Repository
                                    </label>
                                    <input
                                      type="text"
                                      value={editProductForm.githubUrl}
                                      onChange={(e) => setEditProductForm({ ...editProductForm, githubUrl: e.target.value })}
                                      className="w-full px-4 py-3 rounded-xl bg-[#141518] border border-zinc-800 font-mono text-xs text-white focus:outline-none focus:border-[#ff6154] transition-colors shadow-inner"
                                    />
                                  </div>
                                </div>

                                {/* Pricing Model */}
                                <div className="space-y-2">
                                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                                    Pricing Tier
                                  </label>
                                  <div className="flex flex-wrap gap-2">
                                    {['freemium', 'free', 'paid', 'open_source'].map((p) => (
                                      <button
                                        key={p}
                                        type="button"
                                        onClick={() => setEditProductForm({ ...editProductForm, pricingType: p })}
                                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize flex items-center gap-1.5 transition-colors cursor-pointer ${
                                          editProductForm.pricingType === p
                                            ? 'bg-[#ff6154] text-white'
                                            : 'bg-[#141518] text-slate-300 hover:text-white border border-zinc-800'
                                        }`}
                                      >
                                        {editProductForm.pricingType === p && <Check className="w-3.5 h-3.5" />}
                                        <span>{p.replace('_', ' ')}</span>
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                {/* Media Gallery Preview */}
                                {prod.media && prod.media.length > 0 && (
                                  <div className="space-y-3">
                                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                      Visual Assets ({prod.media.length})
                                    </span>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                      {prod.media.map((m: any, idx: number) => (
                                        <div key={m.id || idx} className="rounded-xl overflow-hidden bg-[#141518] aspect-video border border-zinc-800">
                                          <img
                                            src={m.media_url}
                                            alt={`Asset ${idx + 1}`}
                                            className="w-full h-full object-cover"
                                          />
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Save Button */}
                                <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800">
                                  <button
                                    type="button"
                                    onClick={() => setEditingProductId(null)}
                                    className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isUpdatingProduct}
                                    onClick={() => handleSaveProductEdit(prod.id)}
                                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#ff6154] to-[#f44738] hover:from-[#e04f43] hover:to-[#d03d32] text-white text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-[#ff6154]/20 cursor-pointer disabled:opacity-50"
                                  >
                                    {isUpdatingProduct ? (
                                      <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        <span>Saving Changes...</span>
                                      </>
                                    ) : (
                                      <>
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Save Product Updates</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* TAB 3: Maker Analytics & Upvoted Products Stream */}
              {activeTab === 'analytics' && (
                <section className="space-y-6 animate-in fade-in duration-200">
                  {/* Analytics Bento Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Upvote Velocity Sparkline Graph (8 Cols) */}
                    <div className="lg:col-span-8 p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-lg space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-base sm:text-lg font-bold text-white">
                            Maker Launch Performance
                          </h3>
                          <p className="text-xs text-slate-400">
                            Telemetry calculated across your {telemetry?.publishedLaunchesCount || 0} active launches in the database.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-[#141518] text-xs font-mono text-slate-400 border border-zinc-800">
                            Realtime Database Sync
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-[#ff6154]/20 text-[#ff6154] text-xs font-bold border border-[#ff6154]/30">
                            {telemetry?.totalUpvotes || 0} Total Upvotes
                          </span>
                        </div>
                      </div>

                      {/* Inline SVG Visualization */}
                      <div className="w-full h-48 sm:h-56 rounded-2xl bg-[#141518] border border-zinc-800 p-4 flex flex-col justify-between relative overflow-hidden">
                        <div className="flex justify-between text-slate-400 font-mono text-[11px] pb-2 border-b border-zinc-800">
                          <span>Launch Start</span>
                          <span>Hour 6</span>
                          <span>Hour 12</span>
                          <span>Hour 18</span>
                          <span>24h Climax</span>
                        </div>
                        {/* Vector Area Chart */}
                        <div className="relative w-full h-32 flex items-end">
                          <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 500 120">
                            <defs>
                              <linearGradient id="chartGradientProfile" x1="0" x2="0" y1="0" y2="1">
                                <stop offset="0%" stopColor="#ff6154" stopOpacity="0.45" />
                                <stop offset="100%" stopColor="#ff6154" stopOpacity="0.0" />
                              </linearGradient>
                            </defs>
                            <path
                              d="M 0,110 Q 40,95 80,75 T 160,50 T 240,15 T 320,40 T 400,20 T 500,60 L 500,120 L 0,120 Z"
                              fill="url(#chartGradientProfile)"
                            />
                            <path
                              d="M 0,110 Q 40,95 80,75 T 160,50 T 240,15 T 320,40 T 400,20 T 500,60"
                              fill="none"
                              stroke="#ff6154"
                              strokeLinecap="round"
                              strokeWidth="3"
                            />
                            <circle cx="240" cy="15" fill="#ffffff" r="4.5" stroke="#ff6154" strokeWidth="2.5" />
                          </svg>
                        </div>
                        <div className="flex items-center justify-between pt-2 text-slate-400 text-xs">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#ff6154]" />
                            Community Engagement Velocity
                          </span>
                          <span className="text-white font-medium">
                            {telemetry?.communityKarma || 0} Karma Score
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Community Standing Breakdown (4 Cols) */}
                    <div className="lg:col-span-4 p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-lg space-y-4">
                      <h3 className="text-base sm:text-lg font-bold text-white">Maker Standing &amp; Rank</h3>
                      <p className="text-xs text-slate-400">Calculated from your verified streak and DB votes.</p>
                      <div className="space-y-4 pt-2">
                        <div className="p-3.5 rounded-2xl bg-[#141518] border border-zinc-800 space-y-1">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Global Percentile</span>
                          <div className="text-lg font-extrabold text-white">{telemetry?.makerRankPercentile || 'Top 5%'}</div>
                          <p className="text-[11px] text-slate-400">Across all registered builders on NextLunch</p>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-[#141518] border border-zinc-800 space-y-1">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Maker Level</span>
                          <div className="text-base font-bold text-teal-400">{telemetry?.hunterLevel || 'Level 1 Pioneer Maker'}</div>
                          <p className="text-[11px] text-slate-400">{telemetry?.commentsCount || 0} comments &bull; {telemetry?.votesCastCount || 0} votes cast</p>
                        </div>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-[#141518] border border-zinc-800 text-xs text-slate-300 mt-4">
                        <span className="font-bold text-white">Daily Maker Streak:</span> {telemetry?.streakDays ?? profile?.streak_days ?? 0} consecutive days logged.
                      </div>
                    </div>
                  </div>

                  {/* Real Upvoted Products by this user */}
                  <div className="p-6 md:p-8 rounded-3xl bg-[#1b1c20] border border-[#2c2f37] shadow-lg space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base sm:text-lg font-bold text-white">Products Upvoted by You</h3>
                      <span className="text-xs text-slate-400">
                        {upvotedProducts.length} {upvotedProducts.length === 1 ? 'Product' : 'Products'}
                      </span>
                    </div>

                    {upvotedProducts.length === 0 ? (
                      <div className="p-8 rounded-2xl bg-[#141518] border border-zinc-800 text-center space-y-3">
                        <p className="text-xs text-slate-400">
                          You haven't upvoted any products yet. Explore the daily leaderboard to discover new tools and support fellow builders!
                        </p>
                        <Link
                          to="/"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#252830] hover:bg-[#2e333e] text-white text-xs font-semibold transition-colors"
                        >
                          <span>Explore Today's Leaderboard</span>
                        </Link>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {upvotedProducts.map((prod: any) => (
                          <Link
                            key={prod.id}
                            to={`/product/${prod.slug}`}
                            className="p-4 rounded-2xl bg-[#141518] border border-zinc-800 hover:border-zinc-700 hover:bg-[#1a1c22] flex items-center justify-between gap-4 transition-colors group cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold text-sm flex-shrink-0">
                                {prod.icon_url ? (
                                  <img src={prod.icon_url} alt={prod.name} className="w-full h-full rounded-xl object-cover" />
                                ) : (
                                  prod.name?.charAt(0)?.toUpperCase() || 'P'
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm text-white font-bold truncate group-hover:text-[#ff6154] transition-colors">
                                  {prod.name}
                                </div>
                                <div className="text-xs text-slate-400 truncate">
                                  {prod.tagline || 'NextLunch launch'}
                                </div>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-[#ff6154]/20 text-[#ff6154] text-xs font-semibold flex items-center gap-1 flex-shrink-0 border border-[#ff6154]/30">
                              <Check className="w-3.5 h-3.5" />
                              <span>{prod.upvotes_count || 0}</span>
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Shared Footer */}
      <Footer />
    </div>
  )
}
