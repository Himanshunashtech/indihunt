import type { Product } from '@/types';

export function getISTStartOfDay(date: Date = new Date()): Date {
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(date.getTime() + IST_OFFSET_MS);
  const istDateStr = istNow.toISOString().split('T')[0];
  return new Date(new Date(`${istDateStr}T00:00:00.000Z`).getTime() - IST_OFFSET_MS);
}

export function compareProductsForRanking(a: Product, b: Product): number {
  if (a.id === b.id) return 0;
  const upvotesDiff = (b.upvotes_count || 0) - (a.upvotes_count || 0);
  if (upvotesDiff !== 0) return upvotesDiff;

  const commentsDiff = (b.comments_count || 0) - (a.comments_count || 0);
  if (commentsDiff !== 0) return commentsDiff;

  const qualityDiff = (b.quality_score || 0) - (a.quality_score || 0);
  if (qualityDiff !== 0) return qualityDiff;

  const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
  const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
  if (timeB !== timeA) return timeB - timeA;

  return (a.id || '').localeCompare(b.id || '');
}
