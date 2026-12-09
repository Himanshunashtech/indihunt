-- ============================================================================
-- Migration 113: Automatic Product Slug History & Redirects
--
-- Keeps old product launch URLs (/products/<old-slug>) working with a
-- 308 Permanent Redirect whenever a maker renames their product.
-- ============================================================================

-- 1. Add previous_slugs array column + GIN index
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS previous_slugs text[] NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_products_previous_slugs_gin
  ON public.products USING GIN (previous_slugs)
  WHERE is_deleted = false;

-- 2. Trigger function: automatically record OLD.slug when a product is renamed
CREATE OR REPLACE FUNCTION public.track_product_previous_slug()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.slug IS NOT NULL AND OLD.slug <> '' AND NEW.slug IS DISTINCT FROM OLD.slug THEN
    NEW.previous_slugs := array(
      SELECT DISTINCT s
      FROM unnest(
        array_append(
          array_remove(COALESCE(OLD.previous_slugs, '{}'), NEW.slug),
          OLD.slug
        )
      ) AS s
      WHERE s IS NOT NULL AND s <> ''
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_track_product_previous_slug ON public.products;

CREATE TRIGGER trg_track_product_previous_slug
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.track_product_previous_slug();

-- 3. Backfill known legacy slug for VGift.us (/products/vgift -> /products/vgiftus)
UPDATE public.products
SET previous_slugs = array_append(
  array_remove(COALESCE(previous_slugs, '{}'), 'vgift'),
  'vgift'
)
WHERE slug = 'vgiftus'
  AND NOT (COALESCE(previous_slugs, '{}') @> ARRAY['vgift']);
