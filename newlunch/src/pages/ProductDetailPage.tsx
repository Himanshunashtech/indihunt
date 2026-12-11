import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Header } from '@/components/home/Header'
import { Sidebar } from '@/components/home/Sidebar'
import { Footer } from '@/components/home/Footer'
import { ProductHeader } from '@/components/product/ProductHeader'
import { ProductSubNav, type ProductTab } from '@/components/product/ProductSubNav'
import { ProductMediaGallery } from '@/components/product/ProductMediaGallery'
import { ProductComments } from '@/components/product/ProductComments'
import { TODAY_PRODUCTS } from '@/components/home/mockData'
import { useAppSelector } from '@/app/hooks'
import {
  ChevronLeft,
  ExternalLink,
  Calendar,
  Tag,
  User,
  Globe,
  Code2,
  AtSign,
  Briefcase,
  Flame,
  Award,
  MapPin,
} from 'lucide-react'
import { productsService } from '@/services/supabase/products.service'
import { useSeo } from '@/hooks/useSeo'

export const ProductDetailPage = () => {
  const { id } = useParams<{ id?: string }>()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<ProductTab>('overview')
  const [dbProduct, setDbProduct] = useState<any>(null)
  const [makerProducts, setMakerProducts] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const todayProducts = useAppSelector((state) => state.products.todayProducts)
  const yesterdayProducts = useAppSelector((state) => state.products.yesterdayProducts)
  const allStateProducts = [...todayProducts, ...yesterdayProducts, ...TODAY_PRODUCTS]

  useEffect(() => {
    let mounted = true
    async function loadProduct() {
      setIsLoading(true)
      setDbProduct(null)
      setMakerProducts([])
      setActiveTab('overview')

      if (!id) {
        if (mounted) setIsLoading(false)
        return
      }

      try {
        const p = await productsService.getProductByIdOrSlug(id)
        if (mounted && p) {
          setDbProduct(p)
          if (p.maker?.id) {
            const byMaker = await productsService.getProductsByMakerId(p.maker.id, 1, 6)
            if (mounted && byMaker?.data) {
              setMakerProducts(byMaker.data.filter((item: any) => item.id !== p.id))
            }
          }
        }
      } catch (e) {
        console.error('Failed to load real product data', e)
      } finally {
        if (mounted) setIsLoading(false)
      }
    }
    loadProduct()
    return () => {
      mounted = false
    }
  }, [id])

  // Find product by id or default to first mock product if not in DB
  const fallbackProduct = allStateProducts.find((p) => p.id === id) || TODAY_PRODUCTS[0]
  const seoName = dbProduct?.name || fallbackProduct.name || 'Product Launch'
  const seoDesc =
    dbProduct?.tagline ||
    dbProduct?.description ||
    fallbackProduct.tagline ||
    'Discover this product launch on IndiHunt.'
  const seoImg = dbProduct?.logo_url || 'https://indihunt.in/og-image.webp'

  useSeo({
    title: `${seoName} — ${seoDesc.slice(0, 60)}`,
    description: seoDesc.slice(0, 160),
    path: id ? `/product/${id}` : '/product',
    type: 'article',
    image: seoImg,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: seoName,
      description: seoDesc,
      applicationCategory: dbProduct?.category || 'DeveloperApplication',
      url: `https://new.indihunt.in${id ? `/product/${id}` : '/product'}`,
      image: seoImg,
    },
  })

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#121212] flex items-center justify-center text-white">
        <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const activeProductId = dbProduct?.id || fallbackProduct.id
  const commentsCount = dbProduct?.comments_count ?? fallbackProduct.commentsCount ?? 0
  const screenshots: string[] = dbProduct?.screenshots || []
  const maker = dbProduct?.maker

  return (
    <div className="min-h-screen font-sans selection:bg-rose-500 selection:text-white bg-[#121212] text-zinc-100">
      {/* Shared Header Banner (Read-only on Product Page) */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        isProductPage={true}
      />

      {/* Main Container Layout with Shared Sidebar */}
      <div className="w-full mx-auto flex-1 flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-screen bg-[#26292e] pr-0 lg:pr-2 pb-2">
          {/* Shared Left Sidebar */}
          <Sidebar
            className="hidden lg:block lg:col-span-3"
            isProductPage={true}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />

          {/* Main Content Area */}
          <main
            className="col-span-12 lg:col-span-9 space-y-6 p-4 sm:p-6 lg:p-10 bg-[#141518] border border-[rgb(55,59,67)] rounded-2xl sm:rounded-3xl lg:rounded-[40px] m-3 sm:m-5 lg:mx-6 lg:my-5 shadow-2xl overflow-hidden"
            style={{
              boxShadow:
                'rgba(0, 0, 0, 0.8) 0px 20px 40px -15px, rgba(255, 255, 255, 0.08) 0px 1px 2px inset, rgba(0, 0, 0, 0.5) 0px 0px 24px inset',
            }}
          >
            {/* Back to feed link */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800/60">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition group"
              >
                <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform text-orange-500" />
                Back to Today&apos;s Launches
              </Link>
              <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono">
                {dbProduct?.slug && <span>/{dbProduct.slug}</span>}
                <span>•</span>
                <span>ID: {activeProductId}</span>
              </div>
            </div>

            {/* Product Meta Header Section */}
            <ProductHeader product={fallbackProduct} dbProduct={dbProduct} />

            {/* Sub Nav Tabs */}
            <ProductSubNav
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              commentsCount={commentsCount}
              screenshotsCount={screenshots.length}
            />

            {/* Tab Views */}
            {activeTab === 'overview' && (
              <>
                <ProductMediaGallery
                  media={dbProduct?.media}
                  screenshots={screenshots}
                  isRealProduct={!!dbProduct}
                />

                <ProductComments
                  productId={activeProductId}
                  makerId={dbProduct?.maker_id || maker?.id}
                  commentsCount={commentsCount}
                />
              </>
            )}

            {activeTab === 'reviews' && (
              <div className="py-4 space-y-6">
                <ProductComments
                  productId={activeProductId}
                  makerId={dbProduct?.maker_id || maker?.id}
                  commentsCount={commentsCount}
                />
              </div>
            )}

            {activeTab === 'details' && (
              <div className="py-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Launch Specifications */}
                  <div className="bg-[#181a1f] rounded-2xl p-5 border border-zinc-800 space-y-4">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Tag className="w-4 h-4 text-[#FF6154]" />
                      Launch Metadata
                    </h3>
                    <dl className="space-y-3 text-xs">
                      <div className="flex justify-between py-1.5 border-b border-zinc-800/70">
                        <dt className="text-zinc-400">Product Name</dt>
                        <dd className="text-zinc-100 font-semibold">
                          {dbProduct?.name || fallbackProduct.name}
                        </dd>
                      </div>
                      {dbProduct?.slug && (
                        <div className="flex justify-between py-1.5 border-b border-zinc-800/70">
                          <dt className="text-zinc-400">Slug</dt>
                          <dd className="text-zinc-200 font-mono">{dbProduct.slug}</dd>
                        </div>
                      )}
                      <div className="flex justify-between py-1.5 border-b border-zinc-800/70">
                        <dt className="text-zinc-400">Pricing Model</dt>
                        <dd className="text-zinc-200 capitalize">
                          {dbProduct?.pricing_type || 'Free / Indie'}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-zinc-800/70">
                        <dt className="text-zinc-400">Launch Status</dt>
                        <dd className="text-emerald-400 font-semibold uppercase">
                          {dbProduct?.status || 'Live'}
                        </dd>
                      </div>
                      {dbProduct?.created_at && (
                        <div className="flex justify-between py-1.5 border-b border-zinc-800/70">
                          <dt className="text-zinc-400 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" /> Created
                          </dt>
                          <dd className="text-zinc-200">
                            {new Date(dbProduct.created_at).toLocaleDateString('en-US', {
                              month: 'long',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </dd>
                        </div>
                      )}
                      {dbProduct?.scheduled_for && (
                        <div className="flex justify-between py-1.5 border-b border-zinc-800/70">
                          <dt className="text-zinc-400">Scheduled For</dt>
                          <dd className="text-zinc-200">
                            {new Date(dbProduct.scheduled_for).toLocaleDateString('en-US', {
                              month: 'long',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </dd>
                        </div>
                      )}
                    </dl>

                    {/* All External Links */}
                    <div className="pt-2 space-y-2">
                      <span className="text-xs font-semibold text-zinc-400 block">
                        Official Links
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {dbProduct?.website_url && (
                          <a
                            href={dbProduct.website_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
                          >
                            <Globe className="w-3.5 h-3.5" /> Website
                            <ExternalLink className="w-3 h-3 text-zinc-400" />
                          </a>
                        )}
                        {dbProduct?.github_url && (
                          <a
                            href={dbProduct.github_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
                          >
                            <Code2 className="w-3.5 h-3.5" /> GitHub
                          </a>
                        )}
                        {dbProduct?.twitter_url && (
                          <a
                            href={
                              dbProduct.twitter_url.startsWith('http')
                                ? dbProduct.twitter_url
                                : `https://x.com/${dbProduct.twitter_url.replace(/^@/, '')}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
                          >
                            <AtSign className="w-3.5 h-3.5" /> X / Twitter
                          </a>
                        )}
                        {dbProduct?.linkedin_url && (
                          <a
                            href={dbProduct.linkedin_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
                          >
                            <Briefcase className="w-3.5 h-3.5" /> LinkedIn
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Maker Profile Summary */}
                  <div className="bg-[#181a1f] rounded-2xl p-5 border border-zinc-800 space-y-4">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <User className="w-4 h-4 text-[#FF6154]" />
                      Maker Profile
                    </h3>
                    {maker ? (
                      <div className="space-y-4">
                        <div className="flex items-center gap-3.5">
                          {maker.avatar_url ? (
                            <img
                              src={maker.avatar_url}
                              alt={maker.full_name || maker.username}
                              className="w-12 h-12 rounded-full object-cover border border-zinc-700"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center">
                              {(maker.full_name || maker.username || 'M').charAt(0)}
                            </div>
                          )}
                          <div>
                            <Link
                              to={`/profile/${maker.username}`}
                              className="text-base font-bold text-white hover:text-orange-400 transition"
                            >
                              {maker.full_name || maker.username}
                            </Link>
                            <p className="text-xs text-zinc-400">@{maker.username}</p>
                          </div>
                        </div>

                        {maker.headline && (
                          <p className="text-xs text-zinc-300 leading-relaxed">{maker.headline}</p>
                        )}

                        <div className="flex flex-wrap gap-3 text-xs text-zinc-300">
                          {maker.location && (
                            <span className="inline-flex items-center gap-1 text-zinc-400">
                              <MapPin className="w-3.5 h-3.5" /> {maker.location}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-orange-400">
                            <Flame className="w-3.5 h-3.5 fill-current" />{' '}
                            {maker.streak_count || 0}d streak
                          </span>
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <Award className="w-3.5 h-3.5" /> {maker.karma_points || 0} karma
                          </span>
                        </div>

                        <Link
                          to={`/profile/${maker.username}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-400 hover:text-orange-300 transition"
                        >
                          View Maker Profile &rarr;
                        </Link>
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-500">
                        Maker details are not available for this launch.
                      </p>
                    )}
                  </div>
                </div>

                {/* Other launches by the same maker */}
                {makerProducts.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                      More from {maker?.full_name || maker?.username || 'this Maker'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {makerProducts.map((mp) => (
                        <Link
                          key={mp.id}
                          to={`/product/${mp.slug || mp.id}`}
                          className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#181a1f] border border-zinc-800 hover:border-zinc-600 transition group"
                        >
                          {mp.logo_url ? (
                            <img
                              src={mp.logo_url}
                              alt={mp.name}
                              className="w-10 h-10 rounded-xl object-cover border border-zinc-700 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center font-bold text-white shrink-0">
                              {mp.name?.charAt(0) || 'P'}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-white group-hover:text-orange-400 truncate">
                              {mp.name}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate">{mp.tagline}</div>
                          </div>
                          <span className="text-xs font-mono text-orange-400 shrink-0">
                            ▲ {mp.upvotes_count || 0}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Shared Footer */}
      <Footer />
    </div>
  )
}
