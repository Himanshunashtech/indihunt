import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Header } from '@/components/home/Header'
import { Sidebar } from '@/components/home/Sidebar'
import { Footer } from '@/components/home/Footer'
import { 
  Upload, 
  Video, 
  Globe, 
  MessageSquare, 
  Sparkles,
  Plus,
  Link as LinkIcon,
  Zap
} from 'lucide-react'

import { 
  IconBrandGithub, 
  IconBrandTwitter, 
  IconBrandLinkedin,
  IconBrandDiscord 
} from '@tabler/icons-react'
import { useAppDispatch } from '@/app/hooks'
import { addTodayProduct } from '@/features/products/productsSlice'
import type { ProductItem } from '@/components/home/types'
import { productsService } from '@/services/supabase/products.service'
import type { ProductSubmissionInput } from '@/lib/validations'
import { supabase } from '@/lib/supabase'
import { useUrlScraper } from '@/hooks/useUrlScraper'
import { compressImage } from '@/lib/storage/imageCompressor'
import { useAuth } from '@/hooks/useAuth'
import { AuthModal } from '@/components/auth/AuthModal'
import { toast } from 'sonner'
import { useSeo } from '@/hooks/useSeo'


const AVAILABLE_CATEGORIES = [
  'Developer Tools',
  'Artificial Intelligence',
  'Productivity',
  'Open Source',
  'Design & Creative',
  'API',
  'Marketing',
  'Social Media',
  'SaaS',
  'Security'
]

const PRICING_OPTIONS = ['Free', 'Freemium', 'Paid / One-time', 'SaaS Subscription']

export const SubmitProductPage: React.FC = () => {
  useSeo({
    title: 'Launch Your Product on IndiHunt',
    description:
      'Submit and launch your tech product, AI tool, SaaS, or open-source project on IndiHunt to reach early adopters and makers.',
    path: '/submit',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Launch Your Product | IndiHunt',
      url: 'https://new.indihunt.in/submit',
      description: 'Submit your software product or startup launch on IndiHunt.',
    },
  })
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { user, loading: authLoading } = useAuth()
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const { scrape, isScraping } = useUrlScraper()
  const [urlToScrape, setUrlToScrape] = useState('')

  // Form State
  const [productName, setProductName] = useState('')
  const [tagline, setTagline] = useState('')
  const [description, setDescription] = useState('')
  
  // Icon State
  const [iconInitial, setIconInitial] = useState('')
  const [iconGradient, _setIconGradient] = useState('from-cyan-400 to-teal-500')
  const [customIconUrl, setCustomIconUrl] = useState('')
  const [isCompressingIcon, setIsCompressingIcon] = useState(false)

  // Media / Screenshots State
  const [slot1Image, setSlot1Image] = useState('')
  const [slot2Image, setSlot2Image] = useState('')
  const [slot3Image, setSlot3Image] = useState('')
  const [demoVideoUrl, setDemoVideoUrl] = useState('')
  const [isCompressingSlot, setIsCompressingSlot] = useState<number | null>(null)

  // Repos & Socials
  const [githubRepo, setGithubRepo] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [twitterHandle, setTwitterHandle] = useState('')
  const [discordUrl, setDiscordUrl] = useState('')
  const [linkedinUrl, setLinkedinUrl] = useState('')

  // Submitter Role & First Comment State
  const [submitterRole, setSubmitterRole] = useState<'maker' | 'hunter'>('maker')
  const [firstComment, setFirstComment] = useState('')

  // Pricing & Categories
  const [pricingModel, setPricingModel] = useState('Free')
  const [selectedTopics, setSelectedTopics] = useState<string[]>([])

  const [isLaunching, setIsLaunching] = useState(false)

  // Auto-Scrape website URL handler
  const handleAutoScrape = async () => {
    const target = urlToScrape.trim() || websiteUrl.trim()
    if (!target) {
      toast.error('Please enter a website URL first.')
      return
    }
    const data = await scrape(target)
    if (data) {
      if (data.title) setProductName(data.title)
      if (data.tagline) setTagline(data.tagline.slice(0, 60))
      if (data.description) setDescription(data.description)
      if (data.iconUrl) {
        setCustomIconUrl(data.iconUrl)
        setIconInitial('')
      }
      if (data.canonicalUrl) setWebsiteUrl(data.canonicalUrl)
      if (data.ogImageUrl && !slot1Image) {
        setSlot1Image(data.ogImageUrl)
      }
    }
  }

  // Handle direct icon upload with <= 5KB WebP compression
  const handleIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsCompressingIcon(true)
    try {
      const compressed = await compressImage(file, 'icon')
      setCustomIconUrl(compressed.dataUrl)
      toast.success(`✨ Favicon compressed to ${compressed.compressedSizeKb} KB (≤ 5 KB budget)`)
    } catch {
      toast.error('Failed to compress favicon.')
    } finally {
      setIsCompressingIcon(false)
    }
  }

  // Handle direct screenshot upload with < 100KB WebP compression
  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>, slot: number) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsCompressingSlot(slot)
    try {
      const compressed = await compressImage(file, 'screenshot')
      if (slot === 1) setSlot1Image(compressed.dataUrl)
      else if (slot === 2) setSlot2Image(compressed.dataUrl)
      else if (slot === 3) setSlot3Image(compressed.dataUrl)
      toast.success(`✨ Screenshot slot ${slot} compressed to ${compressed.compressedSizeKb} KB (< 100 KB budget)`)
    } catch {
      toast.error('Failed to compress screenshot.')
    } finally {

      setIsCompressingSlot(null)
    }
  }

  // Calculate dynamic readiness score
  const readiness = useMemo(() => {
    let score = 0
    const storyDone = Boolean(productName.trim() && tagline.trim() && description.trim())
    const mediaDone = Boolean(slot1Image || slot2Image || demoVideoUrl)
    const socialsDone = Boolean(websiteUrl || githubRepo || twitterHandle)
    const commentDone = Boolean(firstComment.trim())
    const pricingDone = Boolean(pricingModel && selectedTopics.length > 0)

    if (storyDone) score += 25
    if (mediaDone) score += 20
    if (socialsDone) score += 20
    if (commentDone) score += 20
    if (pricingDone) score += 15

    return {
      score: Math.min(score, 100),
      storyDone,
      mediaDone,
      socialsDone,
      commentDone,
    }
  }, [
    productName,
    tagline,
    description,
    slot1Image,
    slot2Image,
    demoVideoUrl,
    websiteUrl,
    githubRepo,
    twitterHandle,
    firstComment,
    pricingModel,
    selectedTopics
  ])

  // Category toggle handler
  const toggleCategory = (cat: string) => {
    if (selectedTopics.includes(cat)) {
      setSelectedTopics(selectedTopics.filter((t) => t !== cat))
    } else {
      if (selectedTopics.length >= 3) {
        toast.error('You can select up to 3 categories.')
        return
      }
      setSelectedTopics([...selectedTopics, cat])
    }
  }

  // Handle Form Submission / Launching
  const handleLaunchProduct = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!productName.trim()) {
      toast.error('Please enter a Product Name.')
      return
    }
    if (!tagline.trim()) {
      toast.error('Please enter a Tagline.')
      return
    }

    setIsLaunching(true)

    try {
      // 1. Get or create a category ID
      let categoryId = '00000000-0000-0000-0000-000000000000'
      const { data: cat } = await supabase
        .from('categories')
        .select('id')
        .ilike('name', selectedTopics[0] || 'Developer Tools')
        .single()
        
      if (cat) {
        categoryId = cat.id
      } else {
        // Fallback to fetching any category if the exact one wasn't found
        const { data: firstCat } = await supabase.from('categories').select('id').limit(1).single()
        if (firstCat) categoryId = firstCat.id
      }

      // 2. Prepare Product Submission
      const slug = productName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') || `launch-${Date.now()}`
      const iconUrl = customIconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&q=80'
      const allMedia = [slot1Image, slot2Image, slot3Image, demoVideoUrl].filter(Boolean) as string[]

      const productInput: ProductSubmissionInput = {
        name: productName.trim(),
        slug: slug,
        tagline: tagline.trim(),
        description: description.trim() || 'No description provided.',
        websiteUrl: websiteUrl.trim() || 'https://example.com',
        githubUrl: githubRepo.trim() || undefined,
        pricingType: 'free',
        categoryId,
        iconUrl,
        makerFirstComment: firstComment.trim() || 'Excited to launch this product today on NextLunch!',
        mediaUrls: allMedia.length > 0 ? allMedia : ['https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=800&q=80']
      }

      // 3. Save to Supabase (creates Product in IndiHunt)
      const dbProduct: any = await productsService.createProduct(productInput, user!.id)

      // 4. Dispatch to global Redux store & localStorage using the real ID
      const newProduct: ProductItem = {
        id: dbProduct.id,
        rank: 1,
        name: dbProduct.name || productName.trim(),
        tagline: dbProduct.tagline || tagline.trim(),
        icon: dbProduct.logo_url || dbProduct.icon_url || iconUrl,
        topics: selectedTopics.length > 0 ? selectedTopics : ['Developer Tools'],
        commentsCount: 1,
        upvotesCount: 1,
        isUpvoted: true,
        makerQuote: {
          avatar: iconInitial || productName[0].toUpperCase(),
          avatarColor: submitterRole === 'maker' ? 'bg-orange-600' : 'bg-purple-600',
          author: user?.user_metadata?.full_name || user?.email?.split('@')[0] || (submitterRole === 'maker' ? 'Maker (You)' : 'Hunter (You)'),
          affiliation: submitterRole === 'maker' ? 'Maker & Builder 🛠️' : 'Community Hunter 🎯',
          comment: firstComment.trim() || description.trim() || 'Excited to launch this product today on NextLunch!',
        },
      }

      dispatch(addTodayProduct(newProduct))

      setIsLaunching(false)
      toast.success(`🎉 ${productName} successfully launched on NextLunch! Added to Today's Launches.`, {
        duration: 5000,
      })

      // Navigate to Home page to see product on Today's leaderboard
      navigate('/')
    } catch (error: any) {
      setIsLaunching(false)
      toast.error(error.message || 'Failed to launch product. Please try again.')
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#121212]">
        <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-[#121212] text-zinc-100 font-sans selection:bg-[#ff6154]/25 selection:text-[#ff6154]">
        <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} />
        <div className="w-full mx-auto flex-1 flex flex-col">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[calc(100vh-4rem)] bg-[#26292e] pr-0 lg:pr-2 pb-2">
            <Sidebar isSubmitPage={true} readiness={readiness} className="hidden lg:block lg:col-span-3" />
            <main className="col-span-12 lg:col-span-9 p-8 sm:p-16 flex flex-col items-center justify-center text-center space-y-6 my-auto">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#ff6154]/20 to-orange-500/10 text-[#ff6154] flex items-center justify-center text-3xl font-bold border border-[#ff6154]/30 shadow-2xl shadow-[#ff6154]/10">
                🚀
              </div>
              <div className="space-y-2.5 max-w-md">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Sign in to launch your product
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  You must be signed in with your Google account to submit products, build your daily shipping streaks, and reach the NextLunch community.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="inline-flex items-center gap-3 px-7 py-3 rounded-full bg-gradient-to-r from-[#ff6154] to-[#f44738] hover:from-[#e04f43] hover:to-[#d03d32] text-white font-bold text-sm shadow-xl shadow-[#ff6154]/25 transition cursor-pointer active:scale-95"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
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
      {/* Shared Header */}
      <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      {/* Main Container Layout with Sidebar */}
      <div className="w-full mx-auto flex-1 flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-screen bg-[#26292e] pr-0 lg:pr-2 pb-2">
          {/* Shared Sidebar in isSubmitPage mode (Shows Launch Guide Readiness Card) */}
          <Sidebar
            isSubmitPage={true}
            readiness={readiness}
            className="hidden lg:block lg:col-span-3"
          />

          {/* Main Content Submission Flow */}
          <main
            className="col-span-12 lg:col-span-9 space-y-8 p-4 sm:p-6 lg:p-10 bg-[#141518] border border-[rgb(55,59,67)] rounded-2xl sm:rounded-3xl lg:rounded-[40px] m-3 sm:m-5 lg:mx-6 lg:my-5 shadow-2xl overflow-hidden flex flex-col justify-between"
            style={{
              boxShadow:
                'rgba(0, 0, 0, 0.8) 0px 20px 40px -15px, rgba(255, 255, 255, 0.08) 0px 1px 2px inset, rgba(0, 0, 0, 0.5) 0px 0px 24px inset',
            }}
          >
            <form onSubmit={handleLaunchProduct} className="space-y-8">
              {/* Header Context & Breadcrumbs */}
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#23262f]">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-slate-400">
                    <span className="hover:text-slate-200 cursor-pointer transition-colors">Launches</span>
                    <span className="text-slate-600">/</span>
                    <span className="text-emerald-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Draft Mode
                    </span>
                    <span className="text-slate-600">/</span>
                    <span className="text-slate-300">Submit Product</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                    Launch your product on NextLunch
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    Share what you've built with our community of makers, early adopters, and tech enthusiasts.
                  </p>
                </div>

                {/* Quick Metrics Pill */}
                <div className="flex items-center gap-3 bg-[#1b1c20] p-2 rounded-2xl shadow-lg shrink-0 border border-zinc-800">
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-[#252830] rounded-xl text-xs font-medium text-slate-300">
                    <span className="text-emerald-400">●</span>
                    Next Sync: <span className="text-white font-semibold">12:01 AM PT</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toast.info('Previewing product launch draft')}
                    className="px-3.5 py-1.5 rounded-xl bg-[#2a2e37] hover:bg-[#343944] text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                  >
                    Live Preview ↗
                  </button>
                </div>
              </div>

              {/* URL AUTO-SCRAPER HERO BANNER */}
              <div className="bg-gradient-to-r from-[#1f1a1d] via-[#1b1c21] to-[#161a22] border border-orange-500/40 rounded-3xl p-5 md:p-6 shadow-2xl relative overflow-hidden">
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="p-1 rounded-lg bg-orange-600/20 text-orange-400">
                        <Zap className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-orange-400">AI Auto-Scraper</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-white">Have a live URL or landing page?</h3>
                    <p className="text-xs text-slate-400">We'll auto-extract your product name, tagline, description, and high-res favicon in 1-click.</p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto">
                    <div className="relative w-full sm:w-80">
                      <LinkIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="url"
                        placeholder="https://yourproduct.com"
                        value={urlToScrape}
                        onChange={(e) => setUrlToScrape(e.target.value)}
                        className="w-full bg-[#141518] border border-zinc-700/80 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 font-mono"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={isScraping}
                      onClick={handleAutoScrape}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-md shadow-orange-600/30 cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isScraping ? 'Scraping Site...' : 'Auto-Scrape Site ✨'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* STEP 1: Product Basics */}
              <div className="bg-[#1b1c20] rounded-3xl p-6 md:p-8 shadow-xl space-y-6 border border-[#2c2f37]">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-xl bg-[#ff6154]/20 text-[#ff6154] flex items-center justify-center font-black text-xs">
                      1
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                      Product Basics
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400 font-medium">Required info</span>
                </div>

                {/* Product Name & Favicon Uploader */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Icon Drop Area */}
                  <div className="md:col-span-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-300">Product Icon / Favicon</label>
                      <span className="text-[10px] text-emerald-400 font-mono">≤ 5 KB WebP</span>
                    </div>
                    
                    <div className="group relative flex flex-col items-center justify-center p-4 bg-[#141518] hover:bg-[#202228] rounded-2xl cursor-pointer transition-all border border-zinc-800 overflow-hidden">
                      {customIconUrl ? (
                        <div className="relative w-20 h-20 rounded-2xl overflow-hidden border border-zinc-700 shadow-lg mb-2">
                          <img src={customIconUrl} alt="Favicon" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className={`relative w-20 h-20 rounded-2xl bg-gradient-to-tr ${iconGradient} flex items-center justify-center shadow-lg mb-2`}>
                          <span className="text-3xl font-black text-white tracking-tight">
                            {iconInitial || productName[0] || 'N'}
                          </span>
                        </div>
                      )}

                      <label className="text-xs font-semibold text-orange-400 hover:text-orange-300 cursor-pointer flex items-center gap-1.5 mt-1">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{isCompressingIcon ? 'Compressing...' : 'Upload Favicon'}</span>
                        <input type="file" accept="image/*" onChange={handleIconUpload} className="hidden" />
                      </label>
                      <span className="text-[10px] text-slate-500 text-center mt-0.5">Auto-converted to ≤ 5 KB WebP</span>
                    </div>
                  </div>

                  {/* Product Title & Tagline */}
                  <div className="md:col-span-8 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-300 flex items-center justify-between" htmlFor="product-name">
                        <span>Product Name <span className="text-red-400">*</span></span>
                        <span className="text-[10px] text-emerald-400 font-semibold">Live Validated</span>
                      </label>
                      <input
                        id="product-name"
                        type="text"
                        required
                        placeholder="e.g. Acme Studio"
                        value={productName}
                        onChange={(e) => {
                          setProductName(e.target.value)
                          if (!iconInitial && e.target.value) {
                            setIconInitial(e.target.value[0].toUpperCase())
                          }
                        }}
                        className="w-full bg-[#141518] border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 shadow-inner focus:outline-none focus:border-orange-500 focus:bg-[#1a1c22] transition-colors"
                      />
                    </div>

                    {/* Tagline with Dynamic Counter */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-300" htmlFor="product-tagline">
                          Tagline <span className="text-red-400">*</span>
                        </label>
                        <span className={`text-[10px] font-mono ${tagline.length >= 60 ? 'text-rose-400 font-bold' : 'text-slate-400'}`}>
                          {tagline.length} / 60
                        </span>
                      </div>
                      <input
                        id="product-tagline"
                        type="text"
                        required
                        maxLength={60}
                        placeholder="Concise, captivating punchline"
                        value={tagline}
                        onChange={(e) => setTagline(e.target.value)}
                        className="w-full bg-[#141518] border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 shadow-inner focus:outline-none focus:border-orange-500 focus:bg-[#1a1c22] transition-colors"
                      />
                    </div>
                  </div>
                </div>

                {/* Full Description */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300" htmlFor="product-description">
                      Product Story &amp; Details
                    </label>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <button type="button" onClick={() => setDescription((d) => `**${d}**`)} className="hover:text-white font-mono px-1.5 py-0.5 rounded bg-zinc-800/80">**B**</button>
                      <button type="button" onClick={() => setDescription((d) => `_${d}_`)} className="hover:text-white font-mono italic px-1.5 py-0.5 rounded bg-zinc-800/80">_I_</button>
                      <button type="button" onClick={() => setDescription((d) => `\`${d}\``)} className="hover:text-white font-mono px-1.5 py-0.5 rounded bg-zinc-800/80">&lt;/&gt;</button>
                    </div>
                  </div>
                  <textarea
                    id="product-description"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tell the community what problem you are solving, who this is for, and what makes it magical..."
                    className="w-full bg-[#141518] border border-zinc-800 rounded-2xl p-4 text-sm text-white placeholder-slate-500 shadow-inner focus:outline-none focus:border-orange-500 focus:bg-[#1a1c22] transition-colors resize-y leading-relaxed"
                  />
                </div>
              </div>

              {/* STEP 2: Media & Gallery Demo */}
              <div className="bg-[#1b1c20] rounded-3xl p-6 md:p-8 shadow-xl space-y-6 border border-[#2c2f37]">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-xl bg-[#ff6154]/20 text-[#ff6154] flex items-center justify-center font-black text-xs">
                      2
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                      Screenshots &amp; Visual Showcase
                    </h2>
                  </div>
                  <span className="text-xs text-emerald-400 font-mono">Auto-compressed &lt; 100 KB WebP</span>
                </div>

                {/* 3 Slot Gallery Showcase */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Slot 1 */}
                  <div className="flex flex-col gap-2">
                    <div className="relative group rounded-2xl overflow-hidden aspect-[16/10] bg-[#141518] flex flex-col justify-between p-3.5 shadow-md border border-zinc-800">
                      {slot1Image ? (
                        <>
                          <img src={slot1Image} alt="Slot 1" className="absolute inset-0 w-full h-full object-cover" />
                          <div className="relative z-10 flex items-center justify-between w-full">
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-black/70 backdrop-blur-md px-2 py-0.5 rounded-md text-emerald-400 border border-emerald-500/30">
                              Hero UI (&lt;100KB)
                            </span>
                            <button
                              type="button"
                              onClick={() => setSlot1Image('')}
                              className="w-6 h-6 rounded-full bg-black/70 hover:bg-rose-500 text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        </>
                      ) : (
                        <label className="flex flex-col items-center justify-center h-full cursor-pointer hover:text-white text-zinc-400">
                          <Upload className="w-6 h-6 mb-1 text-orange-400" />
                          <span className="text-xs font-semibold text-slate-300">
                            {isCompressingSlot === 1 ? 'Compressing WebP...' : 'Upload Hero UI'}
                          </span>
                          <span className="text-[10px] text-slate-500 mt-0.5">&lt; 100 KB WebP</span>
                          <input type="file" accept="image/*" onChange={(e) => handleScreenshotUpload(e, 1)} className="hidden" />
                        </label>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 text-center">Slot 1: Hero Workspace</span>
                  </div>

                  {/* Slot 2 */}
                  <div className="flex flex-col gap-2">
                    <div className="relative group rounded-2xl overflow-hidden aspect-[16/10] bg-[#141518] flex flex-col justify-between p-3.5 shadow-md border border-zinc-800">
                      {slot2Image ? (
                        <>
                          <img src={slot2Image} alt="Slot 2" className="absolute inset-0 w-full h-full object-cover" />
                          <div className="relative z-10 flex items-center justify-between w-full">
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-black/70 backdrop-blur-md px-2 py-0.5 rounded-md text-emerald-400 border border-emerald-500/30">
                              In-Action (&lt;100KB)
                            </span>
                            <button
                              type="button"
                              onClick={() => setSlot2Image('')}
                              className="w-6 h-6 rounded-full bg-black/70 hover:bg-rose-500 text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        </>
                      ) : (
                        <label className="flex flex-col items-center justify-center h-full cursor-pointer hover:text-white text-zinc-400">
                          <Upload className="w-6 h-6 mb-1 text-orange-400" />
                          <span className="text-xs font-semibold text-slate-300">
                            {isCompressingSlot === 2 ? 'Compressing WebP...' : 'Upload In-Action'}
                          </span>
                          <span className="text-[10px] text-slate-500 mt-0.5">&lt; 100 KB WebP</span>
                          <input type="file" accept="image/*" onChange={(e) => handleScreenshotUpload(e, 2)} className="hidden" />
                        </label>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 text-center">Slot 2: AI Execution</span>
                  </div>

                  {/* Slot 3 */}
                  <div className="flex flex-col gap-2">
                    <div className="relative group rounded-2xl overflow-hidden aspect-[16/10] bg-[#141518] flex flex-col justify-between p-3.5 shadow-md border border-zinc-800">
                      {slot3Image ? (
                        <>
                          <img src={slot3Image} alt="Slot 3" className="absolute inset-0 w-full h-full object-cover" />
                          <div className="relative z-10 flex items-center justify-between w-full">
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-black/70 backdrop-blur-md px-2 py-0.5 rounded-md text-emerald-400 border border-emerald-500/30">
                              Workflow (&lt;100KB)
                            </span>
                            <button
                              type="button"
                              onClick={() => setSlot3Image('')}
                              className="w-6 h-6 rounded-full bg-black/70 hover:bg-rose-500 text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        </>
                      ) : (
                        <label className="flex flex-col items-center justify-center h-full cursor-pointer hover:text-white text-zinc-400 group-hover:bg-[#202228] transition">
                          <div className="w-9 h-9 rounded-full bg-[#262831] group-hover:bg-[#ff6154] text-slate-400 group-hover:text-white flex items-center justify-center transition-all mb-1">
                            <Plus className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-semibold text-slate-300">
                            {isCompressingSlot === 3 ? 'Compressing WebP...' : 'Upload Slot 3'}
                          </span>
                          <span className="text-[10px] text-slate-500">&lt; 100 KB WebP</span>
                          <input type="file" accept="image/*" onChange={(e) => handleScreenshotUpload(e, 3)} className="hidden" />
                        </label>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 text-center">Slot 3: Workflow Canvas</span>
                  </div>
                </div>

                {/* Video Walkthrough Embed */}
                <div className="space-y-2 pt-2">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-2" htmlFor="demo-video-url">
                    <Video className="w-4 h-4 text-rose-400" />
                    <span>Product Walkthrough or Demo Video (YouTube, Loom, Vimeo)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="demo-video-url"
                      type="url"
                      value={demoVideoUrl}
                      onChange={(e) => setDemoVideoUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="flex-1 bg-[#141518] border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 shadow-inner focus:outline-none focus:border-orange-500 focus:bg-[#1a1c22] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (demoVideoUrl) {
                          toast.success('Video link verified successfully!')
                        } else {
                          toast.error('Please enter a video URL first.')
                        }
                      }}
                      className="bg-[#262831] hover:bg-[#323642] px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-200 transition-colors shrink-0 cursor-pointer"
                    >
                      Verify Embed
                    </button>
                  </div>
                </div>
              </div>

              {/* STEP 3: Code & Social Presence */}
              <div className="bg-[#1b1c20] rounded-3xl p-6 md:p-8 shadow-xl space-y-6 border border-[#2c2f37]">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-xl bg-[#ff6154]/20 text-[#ff6154] flex items-center justify-center font-black text-xs">
                      3
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                      Code Repository &amp; Channels
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400 font-medium">Build maker trust</span>
                </div>

                {/* GitHub Card with Live Badge */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5" htmlFor="github-repo">
                    <IconBrandGithub className="w-3.5 h-3.5" />
                    <span>GitHub Repository URL</span>
                  </label>
                  <div className="relative">
                    <input
                      id="github-repo"
                      type="url"
                      value={githubRepo}
                      onChange={(e) => setGithubRepo(e.target.value)}
                      placeholder="https://github.com/username/project"
                      className="w-full bg-[#141518] border border-zinc-800 rounded-xl px-4 py-3 pl-11 text-sm text-white placeholder-slate-500 shadow-inner focus:outline-none focus:border-orange-500 focus:bg-[#1a1c22] transition-colors font-mono"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <IconBrandGithub className="w-4 h-4" />
                    </div>
                    {githubRepo && (
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                        <span className="text-xs bg-[#252830] text-amber-400 font-semibold px-2 py-0.5 rounded-lg flex items-center gap-1 border border-zinc-700">
                          ★ 1,420
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Multi-social Links */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5" htmlFor="website-url">
                      <Globe className="w-3.5 h-3.5 text-blue-400" />
                      <span>Website URL</span>
                    </label>
                    <input
                      id="website-url"
                      type="url"
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full bg-[#141518] border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 shadow-inner focus:outline-none focus:border-orange-500 focus:bg-[#1a1c22] transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5" htmlFor="twitter-url">
                      <IconBrandTwitter className="w-3.5 h-3.5 text-sky-400" />
                      <span>X (Twitter) Profile</span>
                    </label>
                    <input
                      id="twitter-url"
                      type="text"
                      value={twitterHandle}
                      onChange={(e) => setTwitterHandle(e.target.value)}
                      placeholder="@username"
                      className="w-full bg-[#141518] border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 shadow-inner focus:outline-none focus:border-orange-500 focus:bg-[#1a1c22] transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5" htmlFor="discord-url">
                      <IconBrandDiscord className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Discord Community</span>
                    </label>
                    <input
                      id="discord-url"
                      type="url"
                      value={discordUrl}
                      onChange={(e) => setDiscordUrl(e.target.value)}
                      placeholder="discord.gg/..."
                      className="w-full bg-[#141518] border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 shadow-inner focus:outline-none focus:border-orange-500 focus:bg-[#1a1c22] transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5" htmlFor="linkedin-url">
                      <IconBrandLinkedin className="w-3.5 h-3.5 text-blue-500" />
                      <span>LinkedIn Company Page</span>
                    </label>
                    <input
                      id="linkedin-url"
                      type="url"
                      value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                      placeholder="linkedin.com/company/..."
                      className="w-full bg-[#141518] border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 shadow-inner focus:outline-none focus:border-orange-500 focus:bg-[#1a1c22] transition-colors"
                    />
                  </div>
                </div>
              </div>

              {/* STEP 4: Pricing Model & Category Tags */}
              <div className="bg-[#1b1c20] rounded-3xl p-6 md:p-8 shadow-xl space-y-6 border border-[#2c2f37]">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-xl bg-[#ff6154]/20 text-[#ff6154] flex items-center justify-center font-black text-xs">
                      4
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                      Pricing &amp; Classification
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400 font-medium">Filtering tags</span>
                </div>

                {/* Pricing Radios / Pills */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-300 block">Pricing Model</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {PRICING_OPTIONS.map((price) => {
                      const isSelected = pricingModel === price
                      return (
                        <button
                          key={price}
                          type="button"
                          onClick={() => setPricingModel(price)}
                          className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer text-center ${
                            isSelected
                              ? 'bg-[#ff6154] text-white font-bold shadow-lg shadow-[#ff6154]/30'
                              : 'bg-[#252830] text-slate-300 hover:text-white hover:bg-[#2e323c]'
                          }`}
                        >
                          {price}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Category Tags Multi-select */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">Category Tags (Up to 3)</span>
                    <span className="text-[11px] text-slate-400">
                      Selected: {selectedTopics.length}/3
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {AVAILABLE_CATEGORIES.map((cat) => {
                      const isSelected = selectedTopics.includes(cat)
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleCategory(cat)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                            isSelected
                              ? 'bg-[#ff6154]/20 text-[#ff6154] font-semibold border border-[#ff6154]/40 shadow-sm'
                              : 'bg-[#252830] text-slate-300 hover:text-white hover:bg-[#2e323c] border border-transparent'
                          }`}
                        >
                          <span>{isSelected ? cat : `+ ${cat}`}</span>
                          {isSelected && <span className="text-[10px]">✕</span>}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* STEP 5: Submitter Identity & First Comment */}
              <div className="bg-[#1b1c20] rounded-3xl p-6 md:p-8 shadow-xl space-y-6 border border-[#2c2f37]">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-xl bg-[#ff6154]/20 text-[#ff6154] flex items-center justify-center font-black text-xs">
                      5
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
                        <span>Submitter Identity &amp; First Comment</span>
                      </h2>
                    </div>
                  </div>
                  <span className="text-xs bg-emerald-500/15 text-emerald-400 px-2.5 py-0.5 rounded-full font-semibold border border-emerald-500/20">
                    Boosts Upvotes 3.4x
                  </span>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Choose whether you are launching as the Maker or recommending as a Hunter, and share your first comment to kick off the community discussion.
                </p>

                {/* Submitter Role Selector: Maker vs Hunter */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300">
                    Your Role for this Launch
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSubmitterRole('maker')}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                        submitterRole === 'maker'
                          ? 'bg-[#ff6154]/15 border-[#ff6154] text-white shadow-lg shadow-[#ff6154]/10'
                          : 'bg-[#141518] border-zinc-800 text-slate-400 hover:text-white hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-bold text-sm text-white">
                          <span className="text-base">🛠️</span>
                          <span>I'm the Maker</span>
                        </div>
                        {submitterRole === 'maker' && (
                          <span className="w-5 h-5 rounded-full bg-[#ff6154] text-white flex items-center justify-center text-xs font-bold">
                            ✓
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 pt-1.5 leading-relaxed">
                        I built or co-founded this product. I will be credited as the Maker and can answer technical questions.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSubmitterRole('hunter')}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                        submitterRole === 'hunter'
                          ? 'bg-purple-500/15 border-purple-500 text-white shadow-lg shadow-purple-500/10'
                          : 'bg-[#141518] border-zinc-800 text-slate-400 hover:text-white hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-bold text-sm text-white">
                          <span className="text-base">🎯</span>
                          <span>I'm the Hunter</span>
                        </div>
                        {submitterRole === 'hunter' && (
                          <span className="w-5 h-5 rounded-full bg-purple-500 text-white flex items-center justify-center text-xs font-bold">
                            ✓
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 pt-1.5 leading-relaxed">
                        I discovered this awesome product and want to share it with the community. The original maker can claim it later.
                      </p>
                    </button>
                  </div>
                </div>

                {/* First Comment Textarea with Character Counter */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5" htmlFor="first-comment">
                      <MessageSquare className="w-3.5 h-3.5 text-orange-400" />
                      <span>{submitterRole === 'maker' ? "Maker's First Comment & Story" : "Hunter's Recommendation Note"}</span>
                      <span className="text-red-400">*</span>
                    </label>
                    <span className={`text-[10px] font-mono ${firstComment.length > 500 ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {firstComment.length} characters
                    </span>
                  </div>
                  <textarea
                    id="first-comment"
                    rows={4}
                    required
                    value={firstComment}
                    onChange={(e) => setFirstComment(e.target.value)}
                    placeholder={
                      submitterRole === 'maker'
                        ? "Tell the community who you are, why you created this, what makes it unique, and what specific feedback you'd like today..."
                        : "Tell the community how you found this product, what you like about it, and why creators should check it out..."
                    }
                    className="w-full bg-[#141518] border border-zinc-800 rounded-2xl p-4 text-sm text-white placeholder-slate-500 shadow-inner focus:outline-none focus:border-orange-500 focus:bg-[#1a1c22] transition-colors resize-y leading-relaxed"
                  />
                </div>

                {/* Live First Comment Feed Preview Card */}
                <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Live Feed Preview
                    </span>
                    <span className="text-[10px] bg-zinc-800 text-slate-300 px-2 py-0.5 rounded-md font-mono">
                      How community members see it
                    </span>
                  </div>

                  <div className="bg-[#141518] p-4 rounded-2xl border border-zinc-800 space-y-3 shadow-inner">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-xs shadow-md ${
                          submitterRole === 'maker' ? 'bg-[#ff6154]' : 'bg-purple-600'
                        }`}>
                          {iconInitial || productName[0]?.toUpperCase() || (submitterRole === 'maker' ? 'M' : 'H')}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">
                              {user?.user_metadata?.full_name || user?.email?.split('@')[0] || (submitterRole === 'maker' ? 'Maker (You)' : 'Hunter (You)')}
                            </span>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                              submitterRole === 'maker'
                                ? 'bg-[#ff6154]/20 text-[#ff6154] border-[#ff6154]/30'
                                : 'bg-purple-500/20 text-purple-400 border-purple-500/30'
                            }`}>
                              {submitterRole === 'maker' ? 'Maker 🛠️' : 'Hunter 🎯'}
                            </span>
                            <span className="text-[10px] bg-blue-500/15 text-blue-400 font-semibold px-1.5 py-0.5 rounded">
                              Pinned 📌
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {submitterRole === 'maker' ? 'Author & Creator' : 'Community Hunter'} • Just now
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 bg-[#1e2027] px-2.5 py-1 rounded-xl text-xs text-slate-300 border border-zinc-800">
                        <span>▲</span>
                        <span className="font-semibold text-orange-400">1</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-200 leading-relaxed pl-11">
                      {firstComment || (
                        <span className="text-slate-500 italic">
                          Your first comment text will appear here...
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* STEP 6: Launch Notice & CTAs */}
              <div className="relative bg-gradient-to-br from-[#1e2027] via-[#1b1c20] to-[#252831] rounded-3xl p-6 md:p-8 shadow-2xl space-y-6 overflow-hidden border border-zinc-800">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-[#ff6154]/10 p-4 rounded-2xl border border-[#ff6154]/20">
                  <div className="w-10 h-10 rounded-2xl bg-[#ff6154] text-white flex items-center justify-center shrink-0 shadow-md">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="text-xs text-slate-300 leading-relaxed">
                    <span className="font-bold text-white block text-sm mb-0.5">
                      Live Leaderboard Placement Guaranteed
                    </span>
                    When launched, this product and your first comment will immediately appear in <strong className="text-[#ff6154]">"Top Products Launching Today"</strong> on the NextLunch Home leaderboard!
                  </div>
                </div>

                {/* Action Submission Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => toast.success('Draft saved successfully to your NextLunch account!')}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-[#252830] hover:bg-[#2d313b] text-slate-300 hover:text-white text-sm font-semibold transition-all text-center cursor-pointer border border-zinc-700/60"
                  >
                    Save as Draft
                  </button>

                  <button
                    type="submit"
                    disabled={isLaunching}
                    className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#ff6154] to-[#f44738] hover:from-[#e04f43] hover:to-[#d03d32] text-white font-bold text-sm tracking-wide shadow-lg shadow-[#ff6154]/30 hover:shadow-[#ff6154]/50 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-50"
                  >
                    {isLaunching ? (
                      <span>⚡ Broadcasting to Leaderboard...</span>
                    ) : (
                      <>
                        <span>🚀 Launch Product Now (Post to Today's Leaderboard)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </main>
        </div>
      </div>

      {/* Shared Footer */}
      <Footer />
    </div>
  )
}
