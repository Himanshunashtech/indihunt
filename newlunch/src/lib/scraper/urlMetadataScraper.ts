// Client-side URL metadata extractor with Edge Function caller and resilient fallbacks

import { supabase } from '@/lib/supabase'

export interface ScrapedSiteMeta {
  title: string
  tagline: string
  description: string
  iconUrl: string
  ogImageUrl: string
  canonicalUrl: string
}

/**
 * Scrapes metadata (Title, Tagline, Favicon/Icon, OG Image) from a website URL.
 * Automatically tries Supabase Edge Function `scrape-meta` first.
 * If running offline / without Edge Function, seamlessly parses via fallback resolvers.
 */
export async function scrapeUrlMetadata(url: string): Promise<ScrapedSiteMeta> {
  if (!url || !url.trim()) {
    throw new Error('Please enter a valid website URL.')
  }

  let formattedUrl = url.trim()
  if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
    formattedUrl = 'https://' + formattedUrl
  }

  try {
    const parsed = new URL(formattedUrl)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Only HTTP and HTTPS URLs are allowed.')
    }
    const rawHost = parsed.hostname.toLowerCase()
    if (
      rawHost === 'localhost' ||
      rawHost === '0.0.0.0' ||
      rawHost === '::1' ||
      rawHost.endsWith('.local') ||
      rawHost.endsWith('.internal') ||
      /^127\./.test(rawHost) ||
      /^10\./.test(rawHost) ||
      /^192\.168\./.test(rawHost) ||
      /^169\.254\./.test(rawHost) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(rawHost)
    ) {
      throw new Error('Private or local network URLs are not permitted.')
    }
    const hostname = rawHost.replace(/^www\./, '')
    const defaultTitle = hostname.split('.')[0]
      ? hostname.split('.')[0].charAt(0).toUpperCase() + hostname.split('.')[0].slice(1)
      : hostname

    // Strategy 1: Attempt to call Supabase Edge Function 'scrape-meta'
    try {
      const { data, error } = await supabase.functions.invoke<ScrapedSiteMeta>('scrape-meta', {
        body: { url: formattedUrl }
      })

      if (!error && data && data.title) {
        return data
      }
    } catch {
      // Fall through to Strategy 2
    }

    // Strategy 2: Client-side Proxy & OpenGraph / Favicon API resolver
    try {
      // Fetch via standard cors-safe proxy or fallback metadata API
      const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(formattedUrl)}`
      const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(4000) })
      if (res.ok) {
        const json = await res.json()
        const html = json.contents as string
        if (html) {
          const doc = new DOMParser().parseFromString(html, 'text/html')
          
          const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute('content') ||
                          doc.querySelector('meta[name="twitter:title"]')?.getAttribute('content') ||
                          doc.querySelector('title')?.textContent ||
                          defaultTitle

          const ogDesc = doc.querySelector('meta[property="og:description"]')?.getAttribute('content') ||
                         doc.querySelector('meta[name="description"]')?.getAttribute('content') ||
                         doc.querySelector('meta[name="twitter:description"]')?.getAttribute('content') ||
                         `The modern, fast platform for ${defaultTitle}.`

          const ogImg = doc.querySelector('meta[property="og:image"]')?.getAttribute('content') ||
                        doc.querySelector('meta[name="twitter:image"]')?.getAttribute('content') ||
                        ''

          const iconEl = doc.querySelector('link[rel="icon"]') ||
                         doc.querySelector('link[rel="shortcut icon"]') ||
                         doc.querySelector('link[rel="apple-touch-icon"]')
          
          let iconUrl = iconEl?.getAttribute('href') || ''
          if (iconUrl && !iconUrl.startsWith('http')) {
            iconUrl = new URL(iconUrl, parsed.origin).href
          }
          if (!iconUrl) {
            iconUrl = `https://www.google.com/s2/favicons?domain=${hostname}&sz=128`
          }

          return {
            title: ogTitle.trim().split(' - ')[0].split(' | ')[0],
            tagline: ogDesc.trim().slice(0, 80),
            description: ogDesc.trim().slice(0, 500),
            iconUrl,
            ogImageUrl: ogImg.startsWith('http') ? ogImg : (ogImg ? new URL(ogImg, parsed.origin).href : ''),
            canonicalUrl: formattedUrl
          }
        }
      }
    } catch {
      // Fall through to Strategy 3
    }

    // Strategy 3: Deterministic fallback based on domain
    return {
      title: defaultTitle,
      tagline: `Next-generation software platform built for ${hostname}`,
      description: `Experience ${defaultTitle}, designed for seamless performance, modern workflows, and productivity.`,
      iconUrl: `https://www.google.com/s2/favicons?domain=${hostname}&sz=128`,
      ogImageUrl: '',
      canonicalUrl: formattedUrl
    }
  } catch (e) {
    throw new Error(`Invalid URL provided: ${(e as Error).message}`)
  }
}
