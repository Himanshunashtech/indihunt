-- ============================================================================
-- Migration 114: Security & Performance Fixes
--
-- 1. Backfill products.is_deleted = false where NULL and set NOT NULL DEFAULT false
--    so partial indexes (WHERE is_deleted = false) are used cleanly.
-- 2. Add generated STORED slug + B-tree index on public.stories, plus gin_trgm_ops
--    index on public.stories(title) when pg_trgm is available.
-- 3. Wrap auth.uid() / auth.role() in (select ...) for Postgres InitPlan caching
--    on high-traffic RLS policies and consolidate overlapping ad_campaigns SELECTs.
-- 4. Tighten storage.objects 'products' bucket UPDATE/DELETE RLS to owner-only.
-- ============================================================================

-- 1. products.is_deleted NOT NULL DEFAULT false
UPDATE public.products
SET is_deleted = false
WHERE is_deleted IS NULL;

ALTER TABLE public.products
  ALTER COLUMN is_deleted SET DEFAULT false,
  ALTER COLUMN is_deleted SET NOT NULL;

-- 2. stories generated slug + B-tree index + optional trigram index
ALTER TABLE public.stories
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

CREATE INDEX IF NOT EXISTS idx_stories_slug
  ON public.stories (slug);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
    CREATE INDEX IF NOT EXISTS idx_stories_title_trgm
      ON public.stories USING GIN (title gin_trgm_ops);
  END IF;
END $$;

-- 3. InitPlan-cached (select auth.uid()) / (select auth.role()) in RLS policies
-- 3a. Helper functions
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (select auth.uid()) AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_campaign_owner(_campaign_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.ad_campaigns
    WHERE id = _campaign_id AND user_id = (select auth.uid())
  );
$$;

-- 3b. upvotes, thread_upvotes, comment_upvotes (from Migration 105)
DROP POLICY IF EXISTS "Users can insert own upvotes" ON public.upvotes;
CREATE POLICY "Users can insert own upvotes" ON public.upvotes
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own upvotes" ON public.upvotes;
CREATE POLICY "Users can delete own upvotes" ON public.upvotes
  FOR DELETE USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own thread upvotes" ON public.thread_upvotes;
CREATE POLICY "Users can insert own thread upvotes" ON public.thread_upvotes
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own thread upvotes" ON public.thread_upvotes;
CREATE POLICY "Users can delete own thread upvotes" ON public.thread_upvotes
  FOR DELETE USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own comment upvotes" ON public.comment_upvotes;
CREATE POLICY "Users can insert own comment upvotes" ON public.comment_upvotes
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own comment upvotes" ON public.comment_upvotes;
CREATE POLICY "Users can delete own comment upvotes" ON public.comment_upvotes
  FOR DELETE USING ((select auth.uid()) = user_id);

-- 3c. stories & story_comments (from Migration 111 & 74)
DROP POLICY IF EXISTS "Authenticated users can create stories." ON public.stories;
CREATE POLICY "Authenticated users can create stories." ON public.stories
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id OR (select auth.role()) = 'service_role');

DROP POLICY IF EXISTS "Users can update their own stories." ON public.stories;
CREATE POLICY "Users can update their own stories." ON public.stories
  FOR UPDATE USING ((select auth.uid()) = user_id OR (select auth.role()) = 'service_role');

DROP POLICY IF EXISTS "Users can delete their own stories." ON public.stories;
DROP POLICY IF EXISTS "Admins can delete any story" ON public.stories;
CREATE POLICY "Users can delete their own stories." ON public.stories
  FOR DELETE USING (
    (select auth.uid()) = user_id
    OR (select auth.role()) = 'service_role'
    OR public.is_current_user_admin()
  );

DROP POLICY IF EXISTS "Authenticated users can post story comments." ON public.story_comments;
CREATE POLICY "Authenticated users can post story comments." ON public.story_comments
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id OR (select auth.role()) = 'service_role');

DROP POLICY IF EXISTS "Users can delete their own story comments." ON public.story_comments;
CREATE POLICY "Users can delete their own story comments." ON public.story_comments
  FOR DELETE USING ((select auth.uid()) = user_id OR (select auth.role()) = 'service_role');

-- 3d. comments & reviews (from Migration 74)
DROP POLICY IF EXISTS "Admins can delete any comment" ON public.comments;
CREATE POLICY "Admins can delete any comment" ON public.comments
  FOR DELETE USING ((select auth.uid()) = user_id OR public.is_current_user_admin());

DROP POLICY IF EXISTS "Admins can delete any review" ON public.reviews;
CREATE POLICY "Admins can delete any review" ON public.reviews
  FOR DELETE USING ((select auth.uid()) = user_id OR public.is_current_user_admin());

-- 3e. ad_campaigns: consolidate SELECT policies + InitPlan caching on UPDATE/DELETE
DROP POLICY IF EXISTS "Ad campaigns are viewable by anyone" ON public.ad_campaigns;
DROP POLICY IF EXISTS "Admins can view all ad campaigns" ON public.ad_campaigns;
DROP POLICY IF EXISTS "Public can view active ad campaigns" ON public.ad_campaigns;
CREATE POLICY "Public can view active ad campaigns" ON public.ad_campaigns
  FOR SELECT USING (
    status = 'active'
    OR ((select auth.uid()) IS NOT NULL AND (select auth.uid()) = user_id)
    OR public.is_current_user_admin()
  );

DROP POLICY IF EXISTS "Users can update their own ad campaigns" ON public.ad_campaigns;
CREATE POLICY "Users can update their own ad campaigns" ON public.ad_campaigns
  FOR UPDATE USING ((select auth.uid()) = user_id OR public.is_current_user_admin());

DROP POLICY IF EXISTS "Users can delete their own ad campaigns" ON public.ad_campaigns;
DROP POLICY IF EXISTS "Admins can delete any ad campaign" ON public.ad_campaigns;
DROP POLICY IF EXISTS "Users and admins can delete ad campaigns" ON public.ad_campaigns;
CREATE POLICY "Users and admins can delete ad campaigns" ON public.ad_campaigns
  FOR DELETE USING ((select auth.uid()) = user_id OR public.is_current_user_admin());

-- 4. storage.objects 'products' bucket UPDATE/DELETE RLS: require owner = (select auth.uid())
DROP POLICY IF EXISTS "Users Update and Delete Product Images" ON storage.objects;
CREATE POLICY "Users Update and Delete Product Images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'products' AND owner = (select auth.uid()))
  WITH CHECK (bucket_id = 'products' AND owner = (select auth.uid()));

DROP POLICY IF EXISTS "Users Delete Product Images" ON storage.objects;
CREATE POLICY "Users Delete Product Images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'products' AND owner = (select auth.uid()));
