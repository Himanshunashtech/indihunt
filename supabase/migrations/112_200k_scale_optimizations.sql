-- ============================================================================
-- Migration 112: 200K+ Yearly Product Scale Optimizations
--
-- 1. Adds generated STORED `slug` column + B-tree index on `public.threads`
--    so /threads/[id] resolves in O(1) without sequential ILIKE scans.
-- 2. Adds keyset/cursor pagination composite indexes on `public.products`
--    for fast deep pagination at 200,000+ rows.
-- 3. Adds `get_platform_pulse_stats()` RPC using pg_class.reltuples
--    estimates to avoid full-table COUNT(*) scans on /t/stats/pulse.
-- ============================================================================

-- 1. Threads generated slug column + B-tree index
ALTER TABLE public.threads
  ADD COLUMN IF NOT EXISTS slug text GENERATED ALWAYS AS (
    regexp_replace(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace(
              regexp_replace(
                regexp_replace(
                  regexp_replace(
                    trim(lower(title)),
                    E'[''\u2019\u2018]', '', 'g'
                  ),
                  '&amp;', 'and', 'g'
                ),
                E'(&quot;|")', '', 'g'
              ),
              '&#[0-9]+;', '', 'g'
            ),
            '&[a-z]+;', '', 'gi'
          ),
          '[^\w\s\-]', '', 'g'
        ),
        '[\s_\-]+', '-', 'g'
      ),
      '^-+|-+$', '', 'g'
    )
  ) STORED;

CREATE INDEX IF NOT EXISTS idx_threads_slug
  ON public.threads (slug);

-- 2. Keyset / Cursor pagination composite indexes on products
CREATE INDEX IF NOT EXISTS idx_products_cursor_created
  ON public.products (created_at DESC, id DESC)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_products_cursor_upvotes
  ON public.products (upvotes_count DESC, id DESC)
  WHERE is_deleted = false;

-- 3. Fast O(1) estimated pulse stats RPC (avoids 3 full-table count scans)
CREATE OR REPLACE FUNCTION public.get_platform_pulse_stats()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT jsonb_build_object(
    'productsCount', GREATEST(
      COALESCE((SELECT reltuples::bigint FROM pg_class WHERE oid = 'public.products'::regclass), 0),
      0
    ),
    'activeMakers', GREATEST(
      COALESCE((SELECT reltuples::bigint FROM pg_class WHERE oid = 'public.profiles'::regclass), 0),
      0
    ),
    'upvotesCount', GREATEST(
      COALESCE((SELECT reltuples::bigint FROM pg_class WHERE oid = 'public.upvotes'::regclass), 0),
      0
    )
  );
$$;
