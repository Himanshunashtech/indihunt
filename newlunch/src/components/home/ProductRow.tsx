import React from 'react'
import { Link } from 'react-router-dom'
import { MessageSquare, BookOpen, Mic, Layers, ChevronUp } from 'lucide-react'
import type { ProductItem } from './types'
import { toast } from 'sonner'

interface ProductRowProps {
  product: ProductItem
  onToggleUpvote: (id: string) => void
}

export const ProductRow: React.FC<ProductRowProps> = ({ product, onToggleUpvote }) => {
  const renderIcon = () => {
    if (typeof product.icon === 'string') {
      return (
        <div className="w-12 h-12 rounded-xl bg-zinc-800 border border-zinc-700/80 overflow-hidden flex items-center justify-center flex-shrink-0 shadow-sm">
          <img src={product.icon} alt={product.name} className="w-full h-full object-cover" />
        </div>
      )
    }
    if (typeof product.icon === 'object') {
      if (product.icon.type === 'gradient') {
        return (
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 shadow-inner overflow-hidden border ${product.icon.color || ''}`}>
            <div className={`w-7 h-7 rounded-full bg-gradient-to-tr ${product.icon.value}`} />
          </div>
        )
      }
      if (product.icon.type === 'icon') {
        if (product.icon.value === 'book') {
          return (
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 font-bold border shadow-sm ${product.icon.color}`}>
              <BookOpen className="w-6 h-6" />
            </div>
          )
        }
        if (product.icon.value === 'mic') {
          return (
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm border ${product.icon.color}`}>
              <Mic className="w-6 h-6 text-pink-400" />
            </div>
          )
        }
        if (product.icon.value === 'layers') {
          return (
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 font-bold shadow-sm ${product.icon.color}`}>
              <Layers className="w-6 h-6 text-black" />
            </div>
          )
        }
      }
      if (product.icon.type === 'text') {
        return (
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-xl shadow-sm border ${product.icon.color}`}>
            <span>{product.icon.text || product.icon.value}</span>
          </div>
        )
      }
    }
    return (
      <div className="w-12 h-12 rounded-xl bg-orange-600 flex items-center justify-center text-white font-bold">
        {product.name.charAt(0)}
      </div>
    )
  }

  return (
    <article className="py-4 px-2 hover:bg-zinc-900/40 rounded-xl transition duration-150">
      <div className="grid grid-cols-12 items-center gap-2">
        {/* Rank & Info */}
        <div className="col-span-7 sm:col-span-6 flex items-center space-x-4 min-w-0">
          <span className="text-sm font-medium text-zinc-400 w-5 text-center flex-shrink-0">
            {product.rank}
          </span>

          <Link to={`/product/${product.slug || product.id}`} className="shrink-0 hover:opacity-90 transition">
            {renderIcon()}
          </Link>

          <div className="min-w-0 pr-2">
            <Link
              to={`/product/${product.slug || product.id}`}
              className="text-base font-medium text-white truncate hover:underline block"
            >
              {product.name}
            </Link>
            <p className="text-xs text-zinc-400 truncate">{product.tagline}</p>
          </div>
        </div>

        {/* Topics */}
        <div className="col-span-3 sm:col-span-4 hidden sm:flex flex-wrap gap-1.5 items-center">
          {product.topics.map((t) => (
            <span
              key={t}
              className="inline-block text-xs bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700 px-2.5 py-1 rounded-md"
            >
              {t}
            </span>
          ))}
        </div>

        {/* Comments & Upvote Score */}
        <div className="col-span-5 sm:col-span-2 flex items-center justify-end space-x-3 sm:space-x-5 ml-auto">
          <span 
            onClick={() => toast.info(`${product.commentsCount} comments on ${product.name}`)}
            className="text-xs text-zinc-400 items-center space-x-1.5 hidden md:flex cursor-pointer hover:text-zinc-200"
          >
            <MessageSquare className="w-4 h-4 text-zinc-500" />
            <span>{product.commentsCount}</span>
          </span>

          <button
            type="button"
            onClick={() => onToggleUpvote(product.id)}
            className={`upvote-pill flex items-center justify-center space-x-1.5 rounded-lg text-xs font-semibold px-3 py-1.5 transition active:scale-95 cursor-pointer ${
              product.isUpvoted
                ? 'bg-[#09351e] border border-emerald-600/60 text-emerald-400'
                : 'border border-zinc-800 bg-zinc-900 hover:bg-zinc-800/80 text-zinc-200'
            }`}
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>{product.upvotesCount}</span>
          </button>
        </div>
      </div>
    </article>
  )
}
