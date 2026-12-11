import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { MessageSquare, Flame, Award, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { commentsService } from '@/services/supabase/comments.service'

interface ProductCommentsProps {
  productId?: string
  makerId?: string
  commentsCount?: number
}

interface DbCommentNode {
  id: string
  user_id?: string
  author_id?: string
  parent_id?: string | null
  content: string
  created_at: string
  upvotes_count?: number
  author?: {
    id?: string
    username?: string
    full_name?: string
    avatar_url?: string | null
    headline?: string | null
    streak_count?: number
    karma_points?: number
  } | null
  replies: DbCommentNode[]
}

const COMMENTS_PAGE_SIZE = 10

const formatRelativeDate = (dateStr: string) => {
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return ''
  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 30) return `${diffDays}d ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

const CommentCard = ({
  comment,
  makerId,
  depth = 0,
}: {
  comment: DbCommentNode
  makerId?: string
  depth?: number
}) => {
  const authorName = comment.author?.full_name || comment.author?.username || 'IndiHunt Member'
  const username = comment.author?.username
  const isMaker = Boolean(
    makerId &&
      (comment.user_id === makerId ||
        comment.author_id === makerId ||
        comment.author?.id === makerId)
  )

  return (
    <article
      className={
        depth === 0
          ? 'bg-[#181a1e] rounded-2xl p-5 border border-zinc-800'
          : 'pt-4 pl-5 border-l-2 border-zinc-800 space-y-2'
      }
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {comment.author?.avatar_url ? (
            <img
              alt={authorName}
              src={comment.author.avatar_url}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-zinc-800 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-indigo-600/80 text-white font-bold text-xs flex items-center justify-center shrink-0">
              {authorName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="flex items-center flex-wrap gap-2 min-w-0">
            {username ? (
              <Link
                to={`/profile/${username}`}
                className="font-bold text-sm text-white hover:text-orange-400 transition-colors truncate"
              >
                {authorName}
              </Link>
            ) : (
              <span className="font-bold text-sm text-white truncate">{authorName}</span>
            )}

            {username && <span className="text-xs text-zinc-500">@{username}</span>}

            {isMaker && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded font-medium">
                Maker
              </span>
            )}

            {comment.author?.streak_count ? (
              <span className="inline-flex items-center gap-0.5 text-[11px] text-orange-400">
                <Flame className="w-3 h-3 fill-current" />
                {comment.author.streak_count}d
              </span>
            ) : null}

            {comment.author?.karma_points ? (
              <span className="inline-flex items-center gap-0.5 text-[11px] text-zinc-400">
                <Award className="w-3 h-3 text-amber-400" />
                {comment.author.karma_points}
              </span>
            ) : null}
          </div>
        </div>

        <span className="text-xs text-zinc-500 shrink-0">
          {formatRelativeDate(comment.created_at)}
        </span>
      </div>

      {comment.author?.headline && depth === 0 && (
        <p className="text-[11px] text-zinc-500 pl-11 mt-0.5">{comment.author.headline}</p>
      )}

      <p className="mt-2.5 text-sm text-zinc-200 leading-relaxed pl-11 whitespace-pre-wrap">
        {comment.content}
      </p>

      {comment.replies.length > 0 && (
        <div className="mt-4 pl-6 sm:pl-10 space-y-4">
          {comment.replies.map((reply) => (
            <CommentCard key={reply.id} comment={reply} makerId={makerId} depth={depth + 1} />
          ))}
        </div>
      )}
    </article>
  )
}

export const ProductComments = ({
  productId,
  makerId,
  commentsCount,
}: ProductCommentsProps = {}) => {
  const [dbComments, setDbComments] = useState<any[]>([])
  const [totalCount, setTotalCount] = useState<number>(commentsCount || 0)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    setPage(1)
    setDbComments([])
    setTotalCount(commentsCount || 0)
  }, [productId, commentsCount])

  useEffect(() => {
    let mounted = true
    if (!productId) {
      setDbComments([])
      return
    }
    setIsLoading(true)
    commentsService
      .getComments(productId, page, COMMENTS_PAGE_SIZE)
      .then((res) => {
        if (!mounted || !res) return
        setDbComments(res.data || [])
        setTotalCount(res.count || res.data?.length || 0)
        setHasMore(Boolean(res.hasMore))
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (mounted) setIsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [productId, page])

  const threadedComments = useMemo(() => {
    const map = new Map<string, DbCommentNode>()
    const roots: DbCommentNode[] = []

    dbComments.forEach((c: any) => {
      map.set(c.id, { ...c, content: c.content || c.body || '', replies: [] })
    })

    map.forEach((node) => {
      if (node.parent_id && map.has(node.parent_id)) {
        map.get(node.parent_id)!.replies.push(node)
      } else {
        roots.push(node)
      }
    })

    return roots
  }, [dbComments])

  const displayCount = totalCount > 0 ? totalCount : commentsCount || 0
  const totalPages = Math.max(1, Math.ceil(displayCount / COMMENTS_PAGE_SIZE))

  return (
    <section className="py-8" data-purpose="comments-discussion-thread">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="w-5 h-5 text-[#FF6154]" />
          <h3 className="text-xl font-bold text-white tracking-tight">
            Discussion &amp; Reviews
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400 font-mono">
            {displayCount} {displayCount === 1 ? 'comment' : 'comments'}
          </span>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-zinc-800/80 text-zinc-400 border border-zinc-700/60">
            Read-only
          </span>
        </div>
      </div>

      {/* Thread Container */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-6 h-6 text-orange-500 animate-spin" />
          </div>
        ) : threadedComments.length > 0 ? (
          threadedComments.map((comment) => (
            <CommentCard key={comment.id} comment={comment} makerId={makerId} />
          ))
        ) : (
          <div className="py-10 text-center border border-dashed border-zinc-800 rounded-2xl bg-[#181a1f]/40">
            <p className="text-zinc-400 font-medium text-sm mb-1">No comments yet on IndiHunt</p>
            <p className="text-zinc-600 text-xs">
              Community reviews and maker notes will appear here when posted on IndiHunt.
            </p>
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="mt-6 pt-5 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-zinc-400 font-mono">
            Page {page} of {totalPages}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || isLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1b1c20] hover:bg-[#252830] text-xs font-semibold text-zinc-300 hover:text-white border border-zinc-800 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1)
              .filter((pNum) => {
                if (totalPages <= 7) return true
                return pNum === 1 || pNum === totalPages || Math.abs(pNum - page) <= 1
              })
              .map((pNum, idx, arr) => {
                const prevNum = arr[idx - 1]
                const showEllipsis = prevNum && pNum - prevNum > 1
                return (
                  <span key={pNum} className="inline-flex items-center gap-1.5">
                    {showEllipsis && <span className="text-xs text-zinc-600 px-1">...</span>}
                    <button
                      type="button"
                      onClick={() => setPage(pNum)}
                      disabled={isLoading}
                      className={`w-8 h-8 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        pNum === page
                          ? 'bg-[#ff6154] text-white shadow-sm shadow-[#ff6154]/25'
                          : 'bg-[#1b1c20] hover:bg-[#252830] text-zinc-400 hover:text-white border border-zinc-800'
                      }`}
                    >
                      {pNum}
                    </button>
                  </span>
                )
              })}

            <button
              type="button"
              onClick={() => setPage((p) => (hasMore || p < totalPages ? p + 1 : p))}
              disabled={(!hasMore && page >= totalPages) || isLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1b1c20] hover:bg-[#252830] text-xs font-semibold text-zinc-300 hover:text-white border border-zinc-800 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
