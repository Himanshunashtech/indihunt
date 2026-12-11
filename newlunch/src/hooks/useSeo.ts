import { useEffect } from 'react'

export interface SeoConfig {
  title: string
  description: string
  path?: string
  type?: 'website' | 'article' | 'profile'
  image?: string
  keywords?: string
  noIndex?: boolean
  jsonLd?: Record<string, unknown> | null
}

const SITE_URL = 'https://new.indihunt.in'
const DEFAULT_IMAGE = 'https://indihunt.in/og-image.webp'

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

export function useSeo({
  title,
  description,
  path = '/',
  type = 'website',
  image = DEFAULT_IMAGE,
  keywords,
  noIndex = false,
  jsonLd = null,
}: SeoConfig) {
  useEffect(() => {
    const cleanPath = path.startsWith('/') ? path : `/${path}`
    const canonicalUrl = `${SITE_URL}${cleanPath}`
    const fullTitle = title.includes('IndiHunt') ? title : `${title} | IndiHunt`

    document.title = fullTitle
    setMetaTag('name', 'description', description)
    if (keywords) {
      setMetaTag('name', 'keywords', keywords)
    }
    setMetaTag(
      'name',
      'robots',
      noIndex ? 'noindex, nofollow, noai, noimageai' : 'index, follow, noai, noimageai'
    )

    setMetaTag('property', 'og:title', fullTitle)
    setMetaTag('property', 'og:description', description)
    setMetaTag('property', 'og:url', canonicalUrl)
    setMetaTag('property', 'og:type', type)
    setMetaTag('property', 'og:image', image || DEFAULT_IMAGE)

    setMetaTag('name', 'twitter:title', fullTitle)
    setMetaTag('name', 'twitter:description', description)
    setMetaTag('name', 'twitter:image', image || DEFAULT_IMAGE)

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.setAttribute('rel', 'canonical')
      document.head.appendChild(canonical)
    }
    canonical.setAttribute('href', canonicalUrl)

    const existingScript = document.querySelector('script[data-seo-jsonld="true"]')
    if (jsonLd) {
      const script = existingScript || document.createElement('script')
      script.setAttribute('type', 'application/ld+json')
      script.setAttribute('data-seo-jsonld', 'true')
      script.textContent = JSON.stringify(jsonLd)
      if (!existingScript) {
        document.head.appendChild(script)
      }
    } else if (existingScript) {
      existingScript.remove()
    }
  }, [title, description, path, type, image, keywords, noIndex, jsonLd])
}
