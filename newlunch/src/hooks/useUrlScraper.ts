// Custom Hook: useUrlScraper for automatic metadata extraction during Launch/Submit

import { useState } from 'react'
import { scrapeUrlMetadata, type ScrapedSiteMeta } from '@/lib/scraper/urlMetadataScraper'
import { toast } from 'sonner'

export function useUrlScraper() {
  const [isScraping, setIsScraping] = useState(false)
  const [scrapedData, setScrapedData] = useState<ScrapedSiteMeta | null>(null)

  const scrape = async (url: string): Promise<ScrapedSiteMeta | null> => {
    if (!url || !url.trim()) {
      toast.error('Please enter a website URL to auto-extract details.')
      return null
    }

    setIsScraping(true)
    const toastId = toast.loading('🔍 Scraping site title, tagline, and favicon...')

    try {
      const data = await scrapeUrlMetadata(url)
      setScrapedData(data)
      toast.success('✨ Auto-extracted metadata & favicon successfully!', { id: toastId })
      return data
    } catch (err: any) {
      toast.error(err.message || 'Failed to auto-extract website metadata', { id: toastId })
      return null
    } finally {
      setIsScraping(false)
    }
  }

  const reset = () => {
    setScrapedData(null)
  }

  return {
    scrape,
    isScraping,
    scrapedData,
    reset,
  }
}
