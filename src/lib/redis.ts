import { Redis } from '@upstash/redis';

// Initialize Upstash Redis client (server-only)
// Note: pass `cache: 'default'` so @upstash/redis does NOT send `cache: 'no-store'` on fetch(),
// which would otherwise force Next.js ISR pages into per-request dynamic rendering (`ƒ`).
export const redis = (typeof window === 'undefined' && process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
      cache: 'default',
    })
  : null;

function isDynamicServerError(error: any): boolean {
  if (!error) return false;
  const message = String(error?.message || '');
  const digest = String(error?.digest || '');
  const name = String(error?.name || '');
  return (
    digest.includes('DYNAMIC_SERVER_USAGE') ||
    name === 'DynamicServerError' ||
    message.includes('Dynamic server usage') ||
    message.includes('DYNAMIC_SERVER_USAGE') ||
    message.includes("couldn't be rendered statically")
  );
}

// L1 In-Memory Server Cache for sub-millisecond local access
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const MAX_L1_ENTRIES = 500;
const MAX_L1_TTL_SECONDS = 60;
const memoryStore = new Map<string, CacheEntry<any>>();

function setL1Cache<T>(key: string, value: T, ttlSeconds: number): void {
  if (ttlSeconds <= 0) {
    memoryStore.delete(key);
    return;
  }
  const cappedTtl = Math.min(ttlSeconds, MAX_L1_TTL_SECONDS);
  if (memoryStore.has(key)) {
    memoryStore.delete(key);
  } else if (memoryStore.size >= MAX_L1_ENTRIES) {
    const oldestKey = memoryStore.keys().next().value;
    if (oldestKey !== undefined) {
      memoryStore.delete(oldestKey);
    }
  }
  memoryStore.set(key, {
    value,
    expiresAt: Date.now() + cappedTtl * 1000,
  });
}

/**
 * Cache helper utilities with L1 (Memory) and L2 (Redis) tiers
 */
export async function getCachedData<T>(key: string): Promise<T | null> {
  const now = Date.now();

  // 1. Check L1 memory cache first (< 1ms)
  const mem = memoryStore.get(key);
  if (mem) {
    if (mem.expiresAt > now) {
      // Refresh LRU position
      memoryStore.delete(key);
      memoryStore.set(key, mem);
      return mem.value as T;
    }
    memoryStore.delete(key);
  }

  // 2. Check L2 Redis cache if available
  try {
    if (redis) {
      const data = await redis.get<T>(key);
      if (data !== null && data !== undefined) {
        // Hydrate L1 memory cache with a capped short TTL
        setL1Cache(key, data, MAX_L1_TTL_SECONDS);
        return data;
      }
    }
  } catch (error) {
    if (!isDynamicServerError(error)) {
      console.warn(`[Redis] Get error for key ${key}:`, error);
    }
  }

  return null;
}

export async function setCachedData<T>(key: string, value: T, expireInSeconds: number = 60): Promise<void> {
  if (expireInSeconds <= 0) {
    memoryStore.delete(key);
    return;
  }

  // Set in L1 memory cache (capped at MAX_L1_TTL_SECONDS)
  setL1Cache(key, value, expireInSeconds);

  // Set in L2 Redis cache
  try {
    if (redis) {
      await redis.set(key, value, { ex: expireInSeconds });
    }
  } catch (error) {
    if (!isDynamicServerError(error)) {
      console.warn(`[Redis] Set error for key ${key}:`, error);
    }
  }
}

export async function invalidateCache(key: string): Promise<void> {
  memoryStore.delete(key);
  try {
    if (redis) {
      await redis.del(key);
    }
  } catch (error) {
    if (!isDynamicServerError(error)) {
      console.warn(`[Redis] Delete error for key ${key}:`, error);
    }
  }
}

export const deleteCachedData = invalidateCache;

export async function invalidateCachePattern(prefix: string): Promise<void> {
  // Evict matching keys from L1 memory
  for (const k of Array.from(memoryStore.keys())) {
    if (k.startsWith(prefix)) {
      memoryStore.delete(k);
    }
  }

  // Evict from L2 Redis if available
  try {
    if (redis) {
      let cursor = "0";
      do {
        const [nextCursor, matchedKeys] = await redis.scan(cursor, { match: `${prefix}*`, count: 100 });
        cursor = nextCursor;
        if (matchedKeys && matchedKeys.length > 0) {
          await redis.del(...matchedKeys);
        }
      } while (cursor !== "0");
    }
  } catch (error) {
    if (!isDynamicServerError(error)) {
      console.warn(`[Redis] Pattern delete error for ${prefix}:`, error);
    }
  }
}

