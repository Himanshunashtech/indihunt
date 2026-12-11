import React, { useEffect, useState } from 'react'
import { ChevronUp, ExternalLink } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

interface BillboardAd {
  id: string
  title?: string
  headline?: string
  description?: string
  tagline?: string
  image_url?: string
  banner_url?: string
  destination_url?: string
  cta_text?: string
  cta_url?: string
  target_url?: string
  website_url?: string
  link?: string
  url?: string
}

const buildAdTargetUrl = (ad: BillboardAd | null): string => {
  const raw =
    ad?.destination_url ||
    ad?.cta_url ||
    ad?.target_url ||
    ad?.website_url ||
    ad?.link ||
    ad?.url ||
    'https://indihunt.in'

  try {
    const parsed = new URL(raw.startsWith('http') ? raw : `https://${raw}`)
    if (!parsed.searchParams.has('utm_source')) {
      parsed.searchParams.set('utm_source', 'new.indihunt.in')
    }
    if (!parsed.searchParams.has('utm_medium')) {
      parsed.searchParams.set('utm_medium', 'paid_ad')
    }
    parsed.searchParams.set('ref', 'new.indihunt.in')
    return parsed.toString()
  } catch {
    return raw
  }
}

export const Footer: React.FC = () => {
  const [ad, setAd] = useState<BillboardAd | null>(null)

  useEffect(() => {
    let mounted = true
    async function loadRandomBillboardAd() {
      if (!isSupabaseConfigured()) return
      try {
        const { data, error } = await (supabase as any)
          .from('billboard_ads')
          .select('*')

        if (!error && data && data.length > 0 && mounted) {
          const activeAds = data.filter((item: any) => item.is_active !== false)
          const pool = activeAds.length > 0 ? activeAds : data
          const randomIndex = Math.floor(Math.random() * pool.length)
          setAd(pool[randomIndex])
        }
      } catch {
        // Ignore if billboard_ads table is unavailable
      }
    }
    loadRandomBillboardAd()
    return () => {
      mounted = false
    }
  }, [])

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const title = ad?.title || ad?.headline || ''
  const description = ad?.description || ad?.tagline || ''
  const bannerImage = ad?.banner_url || ad?.image_url || ''
  const ctaText = ad?.cta_text || 'Learn More'
  const targetUrl = buildAdTargetUrl(ad)

  return (
    <footer className="border-t border-zinc-900 bg-[#26292e] pt-8 pb-12 relative z-20 w-full">
      {/* Full-Width Simple Billboard Banner */}
      {ad && (
        <div className="w-full px-4 sm:px-6 lg:px-8 mb-8">
          <a
            href={targetUrl}
            target="_blank"
            rel="noreferrer"
            className="group block w-full overflow-hidden rounded-2xl border border-zinc-800 bg-[#18191e] hover:border-zinc-700 transition-all shadow-lg"
          >
            {bannerImage ? (
              <div className="w-full bg-[#121318]">
                <img
                  src={bannerImage}
                  alt={title || 'Sponsored Banner'}
                  className="w-full h-auto max-h-72 object-cover block group-hover:scale-[1.005] transition-transform duration-300"
                />
              </div>
            ) : (
              <div className="flex flex-col md:flex-row items-center justify-between gap-6 p-6 sm:p-8">
                <div className="space-y-1.5 flex-1 min-w-0">
                  {title && (
                    <h2 className="text-lg sm:text-xl font-bold text-white group-hover:text-orange-300 transition-colors">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="text-xs sm:text-sm text-zinc-400 line-clamp-2">
                      {description}
                    </p>
                  )}
                </div>

                <span className="inline-flex items-center gap-2 rounded-xl bg-zinc-800 group-hover:bg-[#ff6154] px-5 py-2.5 text-xs font-semibold text-white transition-colors shrink-0">
                  <span>{ctaText}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </div>
            )}
          </a>
        </div>
      )}

      {/* Footer Bottom Bar */}
      <div className="w-full px-4 sm:px-6 lg:px-8 text-xs text-zinc-500 flex flex-wrap justify-between items-center gap-4">
        <a
          href="https://indihunt.in"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-zinc-300 transition-colors"
        >
          indihunt.in
        </a>
        <span>© 2026 IndiHunt. All rights reserved.</span>
      </div>

      {/* Floating Scroll To Top Button */}
      <button
        type="button"
        aria-label="Scroll to top"
        onClick={handleScrollTop}
        className="fixed bottom-6 right-8 w-11 h-11 bg-zinc-800/90 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-full flex items-center justify-center shadow-2xl border border-zinc-700/80 transition-transform active:scale-95 cursor-pointer z-50"
      >
        <ChevronUp className="w-5 h-5" />
      </button>
    </footer>
  )
}
