import React from 'react'
import { Star, Asterisk } from 'lucide-react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'

export interface SimilarProduct {
  id: string
  name: string
  desc: string
  rating: number
  reviewsCount: number
  tags: string[]
  iconType: 'arc' | 'perplexity' | 'sigmaos' | 'custom'
  customIcon?: React.ReactNode
}

const DEFAULT_SIMILAR_PRODUCTS: SimilarProduct[] = [
  {
    id: 'arc',
    name: 'Arc',
    desc: 'A new web browser with a ton of personality',
    rating: 4.8,
    reviewsCount: 237,
    tags: ['Web browsers', 'Safety and Privacy platforms'],
    iconType: 'arc'
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    desc: 'Where Knowledge Begins',
    rating: 4.9,
    reviewsCount: 97,
    tags: ['Search'],
    iconType: 'perplexity'
  },
  {
    id: 'sigmaos',
    name: 'SigmaOS Browser',
    desc: 'The new home for your internet 🏠',
    rating: 4.1,
    reviewsCount: 40,
    tags: ['Web browsers'],
    iconType: 'sigmaos'
  }
]

interface SimilarProductsWidgetProps {
  products?: SimilarProduct[]
}

export const SimilarProductsWidget: React.FC<SimilarProductsWidgetProps> = ({
  products = DEFAULT_SIMILAR_PRODUCTS
}) => {
  const navigate = useNavigate()

  const renderIcon = (product: SimilarProduct) => {
    switch (product.iconType) {
      case 'arc':
        return (
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#ff3b68] via-[#ff6083] to-[#8042f5] p-0.5 shadow-md flex items-center justify-center flex-shrink-0">
            <div className="w-6 h-6 rounded-full border-[3px] border-white flex items-center justify-center" />
          </div>
        )
      case 'perplexity':
        return (
          <div className="w-12 h-12 rounded-2xl bg-[#0f2a30] border border-[#1b4e58] flex items-center justify-center text-[#2dd4bf] shadow-md flex-shrink-0">
            <Asterisk className="w-7 h-7 stroke-[2.5]" />
          </div>
        )
      case 'sigmaos':
        return (
          <div className="w-12 h-12 rounded-2xl bg-[#1e1b2e] border border-[#3b325c] flex items-center justify-center shadow-md flex-shrink-0">
            <div className="w-5 h-5 rounded-full border-[3px] border-[#f97316] relative flex items-center justify-center">
              <span className="w-1.5 h-1.5 bg-[#f97316] rounded-full absolute -bottom-1 -right-1" />
            </div>
          </div>
        )
      default:
        return (
          <div className="w-12 h-12 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center font-bold text-white shadow-md flex-shrink-0">
            {product.name[0]}
          </div>
        )
    }
  }

  return (
    <section
      aria-label="Similar Products"
      className="rounded-3xl bg-[#1c1e22] border border-[#2c2f35] p-5 shadow-lg space-y-6"
    >
      <h2 className="text-lg font-bold text-white tracking-tight">Similar Products</h2>

      <div className="space-y-6">
        {products.map((item) => (
          <article
            key={item.id}
            onClick={() => {
              toast.info(`Opening ${item.name}...`)
              navigate(`/product/${item.id}`)
            }}
            className="group cursor-pointer space-y-3 transition-colors rounded-2xl p-2 -mx-2 hover:bg-[#25282f]/60"
          >
            {/* Header with Icon and Title */}
            <div className="flex items-start gap-3.5">
              {renderIcon(item)}
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-white group-hover:text-orange-400 transition-colors">
                  {item.name}
                </h3>
                <p className="text-xs text-zinc-300/90 leading-snug mt-0.5">
                  {item.desc}
                </p>

                {/* Rating line */}
                <div className="flex items-center gap-1.5 mt-1.5 text-xs">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-white">{item.rating.toFixed(1)}</span>
                  <span className="text-zinc-400 text-[11px]">
                    ({item.reviewsCount} reviews)
                  </span>
                </div>
              </div>
            </div>

            {/* Category tags */}
            {item.tags && item.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pl-[62px]">
                {item.tags.map((tag) => (
                  <span
                    key={tag}
                    onClick={(e) => {
                      e.stopPropagation()
                      toast.info(`Filtering tag: ${tag}`)
                    }}
                    className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#272b33] text-zinc-300 hover:text-white hover:bg-[#323742] text-[11px] font-medium transition border border-[#333842] cursor-pointer"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
