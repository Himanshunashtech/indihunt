import { redis, getCachedData, setCachedData, invalidateCache } from '@/lib/redis';

// In-process single-flight map: prevents cache stampede on cold starts
// When multiple requests arrive simultaneously for the same cold key,
// only 1 hits the DB — the rest wait for the same Promise.
const inflight = new Map<string, Promise<unknown>>();

export async function cached<T>(
  key: string,
  ttlSeconds: number,
  fn: () => Promise<T>
): Promise<T> {
  // L1/L2 cache hit
  const hit = await getCachedData<T>(key);
  if (hit !== null && hit !== undefined) return hit;

  // Single-flight: reuse in-progress fetch
  if (inflight.has(key)) return inflight.get(key) as Promise<T>;

  const p = fn()
    .then(async (v) => {
      if (v !== null && v !== undefined) {
        await setCachedData(key, v, ttlSeconds);
      }
      return v;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, p);
  return p;
}

const FEED_VERSION_KEY = 'feed:version';
const FEED_VERSION_L1_TTL_MS = 5000;
let localFeedVersion: { value: number; expiresAt: number } | null = null;

// Versioned feed cache — bump version atomically on product writes to invalidate all feed keys at once
export async function getFeedVersion(): Promise<number> {
  const now = Date.now();
  if (localFeedVersion && localFeedVersion.expiresAt > now) {
    return localFeedVersion.value;
  }

  try {
    if (redis) {
      const v = await redis.get<number>(FEED_VERSION_KEY);
      const resolved = typeof v === 'number' && Number.isFinite(v) ? v : 1;
      localFeedVersion = { value: resolved, expiresAt: now + FEED_VERSION_L1_TTL_MS };
      return resolved;
    }
  } catch {
    // Fallback to local version on transient Redis errors
  }

  return localFeedVersion?.value ?? 1;
}

export async function bumpFeedVersion(): Promise<void> {
  localFeedVersion = null;
  await invalidateCache(FEED_VERSION_KEY);

  try {
    if (redis) {
      const next = await redis.incr(FEED_VERSION_KEY);
      await redis.expire(FEED_VERSION_KEY, 86400);
      localFeedVersion = { value: next, expiresAt: Date.now() + FEED_VERSION_L1_TTL_MS };
    }
  } catch {
    // Ignore transient Redis errors during invalidation
  }
}
