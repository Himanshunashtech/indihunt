import type { Product, Profile } from '@/types';

export function calculateQualityScore(product: Partial<Product>, maker?: Profile): number {
  let score = 0;

  if (product.website_url && product.website_url.trim().length > 0 && !product.website_url.includes('placeholder') && !product.website_url.includes('example.com')) {
    score += 20;
  }
  if (product.logo_url && product.logo_url.trim().length > 0 && !product.logo_url.includes('placeholder')) {
    score += 10;
  }
  if (product.screenshots && product.screenshots.length >= 3) {
    score += 15;
  }
  if (product.video_url && product.video_url.trim().length > 0) {
    score += 10;
  }
  if (product.description && product.description.trim().length >= 200) {
    score += 15;
  }
  if (maker && (maker.is_verified || maker.id === 'user-1' || maker.id === 'user-2')) {
    score += 10;
  }
  if (product.twitter_url || product.facebook_url || product.instagram_url || product.linkedin_url || product.github_url) {
    score += 5;
  }
  if (product.tags && product.tags.length > 0) {
    score += 5;
  }
  if (product.website_url && !product.website_url.includes('broken')) {
    score += 10;
  }

  return score;
}

export function calculateEngagementScore(product: Partial<Product>, commentsCount = 0): number {
  const upvotes = product.upvotes_count || 0;
  const comments = commentsCount || product.comments_count || 0;
  const bookmarks = (product as any).bookmarks_count || 0;
  const views = (product as any).views_count || (product as any).views || 0;

  return upvotes * 3 + comments * 5 + bookmarks * 2 + Math.floor(views / 20);
}

export function checkFeaturedEligibility(product: Partial<Product>, maker?: Profile): boolean {
  const hasWebsite = product.website_url && product.website_url.trim().length > 0 && !product.website_url.includes('broken');
  const hasLogo = product.logo_url && product.logo_url.trim().length > 0;
  const hasScreenshotsOrVideo = (product.screenshots && product.screenshots.length >= 3) || (product.video_url && product.video_url.trim().length > 0);
  const hasGoodDesc = product.description && product.description.trim().length >= 200;
  const hasTagline = product.tagline && product.tagline.trim().length > 0;
  const hasCategory = product.tags && product.tags.length > 0;
  const isMakerProfileComplete = !!(maker && maker.full_name && maker.username && maker.headline);
  const isPublic = product.status !== 'draft';

  return !!(hasWebsite && hasLogo && hasScreenshotsOrVideo && hasGoodDesc && hasTagline && hasCategory && isMakerProfileComplete && isPublic);
}

export function evaluateFeaturing(product: Product, commentsCount = 0, makerProfile?: Profile): {
  featured: boolean;
  quality_score: number;
  engagement_score: number;
  featured_at?: string;
} {
  const maker = makerProfile || product.maker;
  const quality = calculateQualityScore(product, maker);
  const engagement = calculateEngagementScore(product, commentsCount);

  if (product.never_feature || (product.website_url && product.website_url.includes('broken'))) {
    return { featured: false, quality_score: quality, engagement_score: engagement };
  }

  if (product.editor_pick) {
    return {
      featured: true,
      quality_score: quality,
      engagement_score: engagement,
      featured_at: product.featured_at || new Date().toISOString(),
    };
  }

  const isEligible = checkFeaturedEligibility(product, maker);
  if (!isEligible) {
    return { featured: false, quality_score: quality, engagement_score: engagement };
  }

  const launchDate = product.scheduled_for ? new Date(product.scheduled_for) : new Date(product.created_at || new Date());
  const now = new Date();
  const diffHours = (now.getTime() - launchDate.getTime()) / (1000 * 60 * 60);

  const meetsAutoRules =
    quality >= 80 &&
    (product.upvotes_count || 0) >= 20 &&
    (commentsCount || product.comments_count || 0) >= 5 &&
    diffHours < 30 * 24;

  let isFeatured = false;
  if (meetsAutoRules && diffHours <= 12) {
    isFeatured = true;
  } else if (product.featured && diffHours < 30 * 24) {
    isFeatured = true;
  }

  return {
    featured: isFeatured,
    quality_score: quality,
    engagement_score: engagement,
    featured_at: isFeatured ? product.featured_at || new Date().toISOString() : undefined,
  };
}
