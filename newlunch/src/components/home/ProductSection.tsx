import React from 'react'
import { Link } from 'react-router-dom'
import type { ProductItem } from './types'
import { ProductRow } from './ProductRow'

interface ProductSectionProps {
  title: string
  dateSubtitle?: string
  products: ProductItem[]
  onToggleUpvote: (id: string) => void
  viewAllText?: string
  viewAllTo?: string
  hideHeaderLabels?: boolean
}

export const ProductSection: React.FC<ProductSectionProps> = ({
  title,
  dateSubtitle,
  products,
  onToggleUpvote,
  viewAllText,
  viewAllTo = '/best-products',
  hideHeaderLabels = false,
}) => {
  return (
    <section aria-label={title} className="space-y-4">
      {/* Title & Subtitle */}
      <div className="mb-4">
        <h2 className="text-2xl font-semibold tracking-tight text-white">
          {title}
        </h2>
        {dateSubtitle && (
          <p className="text-sm text-zinc-400 mt-1">{dateSubtitle}</p>
        )}
      </div>

      {/* Table Header Labels */}
      {!hideHeaderLabels && (
        <div className="grid grid-cols-12 text-xs font-normal text-zinc-500 border-b border-zinc-800 pb-2 px-2">
          <div className="col-span-7 sm:col-span-6 pl-10">Name</div>
          <div className="col-span-3 sm:col-span-4 hidden sm:block">Topics</div>
          <div className="col-span-2 text-right pr-12 hidden md:block">Comments</div>
          <div className="col-span-5 sm:col-span-2 text-right">Score</div>
        </div>
      )}

      {/* Product List Rows */}
      <div className="divide-y divide-zinc-800/80">
        {products.map((product) => (
          <ProductRow
            key={product.id}
            product={product}
            onToggleUpvote={onToggleUpvote}
          />
        ))}
      </div>

      {/* Bottom Link for Section */}
      {viewAllText && (
        <div className="text-center pt-5 pb-3">
          <Link
            to={viewAllTo}
            className="inline-block text-sm font-medium text-blue-400 hover:text-blue-300 hover:underline cursor-pointer"
          >
            {viewAllText}
          </Link>
        </div>
      )}
    </section>
  )
}
