import { NextRequest } from 'next/server';

function getDefaultCache(): Cache | null {
  try {
    return (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default ?? null;
  } catch {
    return null;
  }
}

export function isAnonymousCacheableRequest(request: NextRequest): boolean {
  if (request.method !== 'GET') return false;
  const sp = request.nextUrl.searchParams;
  if (sp.has('userId') || sp.has('user_id') || sp.get('admin') === 'true') return false;
  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith('sb-') || c.name.includes('auth-token') || c.name.includes('access_token'));
  return !hasAuthCookie;
}

export async function matchEdgeCache(request: NextRequest): Promise<Response | null> {
  if (!isAnonymousCacheableRequest(request)) return null;
  const cache = getDefaultCache();
  if (!cache) return null;
  try {
    const hit = await cache.match(request.url);
    return hit || null;
  } catch {
    return null;
  }
}

export async function putEdgeCache(
  request: NextRequest,
  response: Response,
  ttlSeconds = 120
): Promise<Response> {
  if (!isAnonymousCacheableRequest(request) || !response.ok) return response;
  const cache = getDefaultCache();
  if (!cache) return response;
  try {
    const cloned = new Response(response.clone().body, {
      status: response.status,
      statusText: response.statusText,
      headers: new Headers(response.headers),
    });
    cloned.headers.set('Cache-Control', `public, max-age=0, s-maxage=${ttlSeconds}, stale-while-revalidate=${ttlSeconds * 3}`);
    await cache.put(request.url, cloned);
  } catch {
    // Ignore edge cache write errors cleanly
  }
  return response;
}
