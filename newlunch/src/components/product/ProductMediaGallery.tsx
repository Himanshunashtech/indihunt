import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, X, Maximize2 } from 'lucide-react'

interface ProductMediaGalleryProps {
  media?: any[]
  screenshots?: string[]
  isRealProduct?: boolean
}

export const ProductMediaGallery = ({
  media,
  screenshots,
  isRealProduct,
}: ProductMediaGalleryProps) => {
  const images =
    screenshots && screenshots.length > 0
      ? screenshots
      : media && media.length > 0
      ? media.map((m: any) => (typeof m === 'string' ? m : m.media_url))
      : []

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null)

  useEffect(() => {
    if (lightboxIdx === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null)
      if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % images.length))
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + images.length) % images.length
        )
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxIdx, images.length])

  return (
    <section className="py-8 border-b border-zinc-800" data-purpose="carousel-gallery">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-bold text-zinc-200 uppercase tracking-wider">
          Product Gallery {images.length > 0 ? `(${images.length})` : ''}
        </h2>
      </div>

      <div className="relative">
        {images.length > 0 ? (
          <div
            className="flex gap-5 overflow-x-auto snap-x pb-4"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {images.map((url: string, idx: number) => (
              <button
                type="button"
                key={idx}
                onClick={() => setLightboxIdx(idx)}
                className="carousel-card relative w-[320px] md:w-[460px] shrink-0 aspect-[16/10] rounded-2xl overflow-hidden bg-[#1a1c20] border border-zinc-800 hover:border-zinc-600 group snap-center shadow-lg cursor-zoom-in transition"
              >
                <img
                  src={url}
                  alt={`Screenshot ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
                <span className="absolute bottom-3 right-3 p-2 rounded-full bg-black/60 backdrop-blur-md text-white opacity-0 group-hover:opacity-100 transition border border-white/10">
                  <Maximize2 className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        ) : isRealProduct ? (
          <div className="flex items-center justify-center p-10 border border-dashed border-zinc-800 rounded-2xl bg-[#181a1f]/50">
            <span className="text-sm text-zinc-500 font-mono">
              No gallery screenshots uploaded for this launch
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div
              className="carousel-card relative aspect-[16/10] rounded-2xl overflow-hidden bg-cover bg-center border border-zinc-800"
              style={{
                backgroundImage:
                  "linear-gradient(to bottom, rgba(17, 24, 39, 0.4), rgba(17, 24, 39, 0.85)), url('https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=800&auto=format&fit=crop&q=80')",
              }}
            >
              <div className="absolute inset-0 p-5 flex flex-col justify-between">
                <span className="w-fit bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-md text-[11px] text-white font-medium border border-white/10">
                  Preview
                </span>
                <p className="font-serif text-lg text-white font-normal">
                  Built by makers, verified by the community.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxIdx !== null && images[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close preview"
            className="absolute top-5 right-5 p-2.5 rounded-full bg-zinc-900/80 hover:bg-zinc-800 text-white border border-zinc-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setLightboxIdx((lightboxIdx - 1 + images.length) % images.length)
              }}
              aria-label="Previous screenshot"
              className="absolute left-4 sm:left-8 p-3 rounded-full bg-zinc-900/80 hover:bg-zinc-800 text-white border border-zinc-700 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          <img
            src={images[lightboxIdx]}
            alt={`Screenshot ${lightboxIdx + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[90vw] rounded-2xl border border-zinc-700 shadow-2xl object-contain"
          />

          {images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setLightboxIdx((lightboxIdx + 1) % images.length)
              }}
              aria-label="Next screenshot"
              className="absolute right-4 sm:right-8 p-3 rounded-full bg-zinc-900/80 hover:bg-zinc-800 text-white border border-zinc-700 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>
      )}
    </section>
  )
}
