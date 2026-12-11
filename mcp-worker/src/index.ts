export interface Env {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
}

const SITE_URL = 'https://indihunt.in';
const PROTOCOL_VERSION = '2025-03-26';
const MAX_BODY_BYTES = 32 * 1024; // 32 KB max JSON-RPC payload
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_GENERAL = 60;
const RATE_LIMIT_TOOL_CALL = 30;

const SERVER_INFO = {
  name: 'indihunt-mcp',
  version: '1.2.0',
  description:
    'IndiHunt Software Registry MCP Server — discover indie SaaS, AI tools, alternatives, maker profiles, and daily/weekly/monthly/yearly leaderboards.',
};

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

const MCP_HEADERS: Record<string, string> = {
  ...SECURITY_HEADERS,
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, Authorization',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, X-RateLimit-Limit, X-RateLimit-Remaining',
  'Cache-Control': 'no-store',
};

// Per-isolate sliding window rate limiter (bounded LRU)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkEdgeRateLimit(ip: string, bucket: 'general' | 'call', limit: number): {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
} {
  const now = Date.now();
  const key = `${bucket}:${ip}`;
  if (rateBuckets.size > 2000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.resetAt <= now || rateBuckets.size > 1500) rateBuckets.delete(k);
    }
  }
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, remaining: limit - 1, retryAfterSec: 60 };
  }
  existing.count += 1;
  const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  if (existing.count > limit) {
    return { allowed: false, remaining: 0, retryAfterSec };
  }
  return { allowed: true, remaining: Math.max(0, limit - existing.count), retryAfterSec };
}

const CATEGORIES = [
  { name: 'Artificial Intelligence', slug: 'artificial-intelligence', aliases: ['ai', 'machine learning', 'ml', 'llm'] },
  { name: 'AI Agents', slug: 'ai-agents', aliases: ['agents', 'autonomous agents', 'agentic'] },
  { name: 'AI Notetakers', slug: 'ai-notetakers', aliases: ['notes', 'transcription', 'meeting notes'] },
  { name: 'Developer Tools', slug: 'developer-tools', aliases: ['devtools', 'cli', 'sdk', 'api'] },
  { name: 'SaaS', slug: 'saas', aliases: ['b2b', 'software', 'cloud'] },
  { name: 'Productivity', slug: 'productivity', aliases: ['workflow', 'tasks', 'automation'] },
  { name: 'Design Tools', slug: 'design-tools', aliases: ['ui', 'ux', 'figma', 'design'] },
  { name: 'Marketing & SEO', slug: 'marketing', aliases: ['seo', 'growth', 'analytics'] },
  { name: 'No-Code & Low-Code', slug: 'no-code', aliases: ['nocode', 'website builder'] },
  { name: 'Fintech & Payments', slug: 'fintech', aliases: ['payments', 'invoicing', 'billing'] },
  { name: 'Open Source', slug: 'open-source', aliases: ['oss', 'github', 'self-hosted'] },
  { name: 'Education & EdTech', slug: 'education', aliases: ['learning', 'courses', 'edtech'] },
  { name: 'E-Commerce', slug: 'ecommerce', aliases: ['store', 'shopify', 'retail'] },
  { name: 'Health & Fitness', slug: 'health-fitness', aliases: ['wellness', 'fitness', 'health'] },
];

const TOOLS = [
  {
    name: 'search_products',
    description:
      'Search IndiHunt software products by keyword, category, pricing type, or open-source status. Returns verified listings, upvotes, pricing, and links.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search keyword (e.g. "invoicing", "ai code editor", "crm")' },
        category: { type: 'string', description: 'Optional category slug or name (e.g. "ai-agents", "developer-tools", "saas")' },
        pricing_type: { type: 'string', enum: ['free', 'freemium', 'paid', 'open_source'], description: 'Optional pricing filter' },
        open_source_only: { type: 'boolean', description: 'Filter to open-source products only' },
        limit: { type: 'number', description: 'Max results to return (1-25, default 10)' },
      },
    },
  },
  {
    name: 'get_product',
    description:
      'Get full profile for a specific product on IndiHunt by slug or UUID, including description, pricing, maker, upvote count, and recent user reviews.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Product slug (e.g. "netlify", "cursor") or product UUID' },
      },
      required: ['slug'],
    },
  },
  {
    name: 'get_top_products',
    description:
      'Get top-ranked products on IndiHunt leaderboard for today, this week, this month, this year, or all time, optionally filtered by category.',
    inputSchema: {
      type: 'object',
      properties: {
        period: { type: 'string', enum: ['today', 'week', 'month', 'year', 'all_time'], description: 'Leaderboard timeframe (default "month")' },
        category: { type: 'string', description: 'Optional category name or slug' },
        limit: { type: 'number', description: 'Max results to return (1-25, default 10)' },
      },
    },
  },
  {
    name: 'get_product_alternatives',
    description: 'Find alternative and competing software products for a given product on IndiHunt, ranked by upvotes.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Product slug or UUID' },
        limit: { type: 'number', description: 'Max alternatives to return (1-15, default 8)' },
      },
      required: ['slug'],
    },
  },
  {
    name: 'compare_products',
    description: 'Compare 2 to 4 software products side by side by their IndiHunt slugs (pricing, open source status, upvotes, reviews, tags, maker).',
    inputSchema: {
      type: 'object',
      properties: {
        slugs: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of 2 to 4 product slugs to compare (e.g. ["cursor", "codex"])',
        },
      },
      required: ['slugs'],
    },
  },
  {
    name: 'get_maker_profile',
    description: 'Get public profile and launched products for an IndiHunt maker by username.',
    inputSchema: {
      type: 'object',
      properties: {
        username: { type: 'string', description: 'Maker username (with or without leading @)' },
      },
      required: ['username'],
    },
  },
  {
    name: 'list_categories',
    description: 'List all official software categories on IndiHunt with their slugs, aliases, and URLs.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'whoami',
    description: 'Return the authenticated IndiHunt account profile and managed launches (requires Authorization: Bearer <token>).',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'preview_or_submit_launch',
    description:
      'Prepare or submit a product launch on IndiHunt. Always call with confirm=false first to show the user a preview and wait for explicit confirmation before calling again with confirm=true.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Product name (2-60 chars)' },
        tagline: { type: 'string', description: 'Short one-line pitch (10-120 chars)' },
        website_url: { type: 'string', description: 'Live product URL (https://...)' },
        description: { type: 'string', description: 'Detailed product description' },
        category: { type: 'string', description: 'Primary category name or slug' },
        pricing_type: { type: 'string', enum: ['free', 'freemium', 'paid', 'open_source'] },
        scheduled_for: { type: 'string', description: 'Optional ISO launch date (YYYY-MM-DD, tomorrow IST or later)' },
        status: { type: 'string', enum: ['draft', 'scheduled'], description: 'Target status (default "draft")' },
        confirm: { type: 'boolean', description: 'Set to true ONLY after showing the preview and receiving explicit user confirmation.' },
      },
      required: ['name', 'tagline', 'website_url'],
    },
  },
  {
    name: 'update_my_launch',
    description:
      'Preview or apply edits (tagline, description, scheduled_for) to a product launch owned by the authenticated maker. Always preview with confirm=false before calling with confirm=true.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Product slug or UUID' },
        tagline: { type: 'string', description: 'Updated tagline' },
        description: { type: 'string', description: 'Updated description' },
        scheduled_for: { type: 'string', description: 'New launch date (YYYY-MM-DD)' },
        confirm: { type: 'boolean', description: 'Set to true ONLY after user confirms the preview.' },
      },
      required: ['slug'],
    },
  },
];

function toProductSlug(name: string): string {
  return (name || '')
    .toLowerCase()
    .trim()
    .replace(/['’‘]/g, '')
    .replace(/&amp;/g, 'and')
    .replace(/(&quot;|")/g, '')
    .replace(/&#[0-9]+;/g, '')
    .replace(/&[a-z]+;/gi, '')
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sanitizeInput(raw: unknown, maxLen = 100): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[%,()*\\{}[\]]/g, '')
    .trim()
    .slice(0, maxLen);
}

function formatProductSummary(p: any) {
  const slug = p.slug || toProductSlug(p.name || '');
  return {
    id: p.id,
    name: p.name,
    slug,
    tagline: p.tagline,
    indihunt_url: `${SITE_URL}/products/${slug}`,
    website_url: p.website_url,
    pricing_type: p.pricing_type || null,
    is_open_source: Boolean(p.is_open_source),
    country: p.country || null,
    tags: Array.isArray(p.tags) ? p.tags : [],
    upvotes_count: Number(p.upvotes_count || 0),
    comments_count: Number(p.comments_count || 0),
    featured: Boolean(p.featured),
    created_at: p.created_at,
    maker: p.maker
      ? {
        username: p.maker.username,
        full_name: p.maker.full_name,
        profile_url: `${SITE_URL}/@${p.maker.username}`,
      }
      : null,
  };
}

async function supabaseGet<T = any>(env: Env, pathAndQuery: string, userJwt?: string): Promise<T[]> {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new Error('Registry backend unavailable');
  }
  const url = `${env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/${pathAndQuery}`;
  const token = userJwt || env.SUPABASE_ANON_KEY;
  const fetchInit: RequestInit & { cf?: { cacheTtl?: number; cacheEverything?: boolean } } = {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  };
  if (!userJwt) {
    fetchInit.cf = { cacheTtl: 120, cacheEverything: true };
  }
  const res = await fetch(url, fetchInit);
  if (!res.ok) {
    throw new Error(`Registry query failed (${res.status})`);
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

async function getAuthenticatedUser(env: Env, authHeader: string | null): Promise<{ id: string; email?: string; jwt: string }> {
  const match = (authHeader || '').match(/^Bearer\s+(.+)$/i);
  const jwt = match?.[1]?.trim();
  if (!jwt || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new Error('Authentication required: pass Authorization: Bearer <your_indihunt_access_token>');
  }
  const res = await fetch(`${env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${jwt}`,
    },
  });
  if (!res.ok) {
    throw new Error('Invalid or expired authentication token');
  }
  const user = (await res.json()) as { id?: string; email?: string };
  if (!user?.id) {
    throw new Error('Unable to resolve authenticated user');
  }
  return { id: user.id, email: user.email, jwt };
}

async function supabaseWrite<T = any>(
  env: Env,
  method: 'POST' | 'PATCH',
  pathAndQuery: string,
  userJwt: string,
  payload: Record<string, any>
): Promise<T[]> {
  const url = `${env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/${pathAndQuery}`;
  const res = await fetch(url, {
    method,
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${userJwt}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Launch write failed (${res.status})`);
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

const PRODUCT_SELECT =
  'id,name,slug,tagline,website_url,tags,status,created_at,upvotes_count,comments_count,featured,country,pricing_type,is_open_source,maker:profiles!maker_id(username,full_name)';

async function executeToolUncached(env: Env, name: string, args: Record<string, any> = {}) {
  if (name === 'list_categories') {
    const categories = CATEGORIES.map((c) => ({
      name: c.name,
      slug: c.slug,
      url: `${SITE_URL}/categories/${c.slug}`,
      aliases: c.aliases,
    }));
    return { categories, total: categories.length };
  }

  if (name === 'search_products') {
    const queryStr = sanitizeInput(args.query, 100);
    const category = sanitizeInput(args.category, 60);
    const pricingType = sanitizeInput(args.pricing_type, 20).toLowerCase();
    const openSourceOnly = Boolean(args.open_source_only);
    const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 25);

    const params = new URLSearchParams();
    params.set('select', PRODUCT_SELECT);
    params.set('is_deleted', 'eq.false');
    params.set('status', 'neq.draft');
    params.set('order', 'upvotes_count.desc');
    params.set('limit', String(limit));

    if (queryStr) {
      params.set('or', `(name.ilike.*${queryStr}*,tagline.ilike.*${queryStr}*)`);
    }
    if (pricingType) {
      params.set('pricing_type', `ilike.*${pricingType}*`);
    }
    if (openSourceOnly) {
      params.set('is_open_source', 'eq.true');
    }
    if (category) {
      params.set('tags', `cs.{${category.replace(/-/g, ' ')}}`);
    }

    const rows = await supabaseGet(env, `products?${params.toString()}`);
    return {
      query: queryStr || null,
      category: category || null,
      pricing_type: pricingType || null,
      open_source_only: openSourceOnly,
      count: rows.length,
      products: rows.map(formatProductSummary),
    };
  }

  if (name === 'get_product') {
    const rawSlug = sanitizeInput(args.slug, 120);
    if (!rawSlug) throw new Error('slug is required');

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawSlug);
    const params = new URLSearchParams();
    params.set('select', `description,${PRODUCT_SELECT}`);
    params.set('is_deleted', 'eq.false');
    params.set(isUuid ? 'id' : 'slug', `eq.${rawSlug}`);
    params.set('limit', '1');

    const rows = await supabaseGet(env, `products?${params.toString()}`);
    if (!rows.length) {
      return { error: `Product not found for slug "${rawSlug}"` };
    }
    const product = rows[0];

    const revParams = new URLSearchParams();
    revParams.set('select', 'rating,comment,created_at,user:profiles!user_id(username,full_name)');
    revParams.set('product_id', `eq.${product.id}`);
    revParams.set('order', 'created_at.desc');
    revParams.set('limit', '5');
    const reviews = await supabaseGet(env, `reviews?${revParams.toString()}`).catch(() => []);

    return {
      ...formatProductSummary(product),
      description: product.description || null,
      recent_reviews: reviews,
    };
  }

  if (name === 'get_top_products') {
    const period = sanitizeInput(args.period || 'month', 20).toLowerCase();
    const category = sanitizeInput(args.category, 60);
    const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 25);

    const params = new URLSearchParams();
    params.set('select', PRODUCT_SELECT);
    params.set('is_deleted', 'eq.false');
    params.set('status', 'neq.draft');
    params.set('order', 'upvotes_count.desc');
    params.set('limit', String(limit));

    if (period === 'today') {
      params.set('created_at', `gte.${new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()}`);
    } else if (period === 'week') {
      params.set('created_at', `gte.${new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()}`);
    } else if (period === 'month') {
      params.set('created_at', `gte.${new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()}`);
    } else if (period === 'year') {
      params.set('created_at', `gte.${new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString()}`);
    }

    if (category) {
      params.set('tags', `cs.{${category.replace(/-/g, ' ')}}`);
    }

    const rows = await supabaseGet(env, `products?${params.toString()}`);
    return {
      period,
      category: category || null,
      count: rows.length,
      products: rows.map(formatProductSummary),
    };
  }

  if (name === 'get_product_alternatives') {
    const rawSlug = sanitizeInput(args.slug, 120);
    if (!rawSlug) throw new Error('slug is required');
    const limit = Math.min(Math.max(Number(args.limit) || 8, 1), 15);

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawSlug);
    const baseParams = new URLSearchParams();
    baseParams.set('select', 'id,name,slug,tags');
    baseParams.set('is_deleted', 'eq.false');
    baseParams.set(isUuid ? 'id' : 'slug', `eq.${rawSlug}`);
    baseParams.set('limit', '1');

    const baseRows = await supabaseGet(env, `products?${baseParams.toString()}`);
    if (!baseRows.length) {
      return { error: `Product not found for "${rawSlug}"`, alternatives: [] };
    }
    const base = baseRows[0];
    const primaryTag = Array.isArray(base.tags) && base.tags.length > 0 ? sanitizeInput(base.tags[0], 50) : '';

    const altParams = new URLSearchParams();
    altParams.set('select', PRODUCT_SELECT);
    altParams.set('is_deleted', 'eq.false');
    altParams.set('status', 'neq.draft');
    altParams.set('id', `neq.${base.id}`);
    altParams.set('order', 'upvotes_count.desc');
    altParams.set('limit', String(limit));
    if (primaryTag) {
      altParams.set('tags', `cs.{${primaryTag}}`);
    }

    const alts = await supabaseGet(env, `products?${altParams.toString()}`);
    return {
      product: { id: base.id, name: base.name, slug: base.slug || toProductSlug(base.name) },
      count: alts.length,
      alternatives: alts.map(formatProductSummary),
    };
  }

  if (name === 'compare_products') {
    const rawSlugs = Array.isArray(args.slugs) ? args.slugs : [];
    const slugs = rawSlugs.map((s) => sanitizeInput(s, 120)).filter(Boolean).slice(0, 4);
    if (slugs.length < 2) {
      throw new Error('Please provide 2 to 4 product slugs to compare');
    }

    const params = new URLSearchParams();
    params.set('select', `description,${PRODUCT_SELECT}`);
    params.set('is_deleted', 'eq.false');
    params.set('slug', `in.(${slugs.join(',')})`);
    params.set('limit', '4');

    const rows = await supabaseGet(env, `products?${params.toString()}`);
    return {
      requested: slugs,
      found: rows.length,
      comparison: rows.map((p) => ({
        ...formatProductSummary(p),
        description: (p.description || '').slice(0, 300) || null,
      })),
    };
  }

  if (name === 'get_maker_profile') {
    const username = sanitizeInput(args.username, 60).replace(/^@/, '').toLowerCase();
    if (!username) throw new Error('username is required');

    const profParams = new URLSearchParams();
    profParams.set(
      'select',
      'id,username,full_name,headline,bio,location,website,twitter_url,github_url,karma_points,streak_count,followers_count,is_verified'
    );
    profParams.set('username', `eq.${username}`);
    profParams.set('limit', '1');

    const profiles = await supabaseGet(env, `profiles?${profParams.toString()}`);
    if (!profiles.length) {
      return { error: `Maker not found for username "${username}"` };
    }
    const maker = profiles[0];

    const prodParams = new URLSearchParams();
    prodParams.set('select', PRODUCT_SELECT);
    prodParams.set('maker_id', `eq.${maker.id}`);
    prodParams.set('is_deleted', 'eq.false');
    prodParams.set('status', 'neq.draft');
    prodParams.set('order', 'upvotes_count.desc');
    prodParams.set('limit', '15');

    const launched = await supabaseGet(env, `products?${prodParams.toString()}`).catch(() => []);
    return {
      maker: {
        username: maker.username,
        full_name: maker.full_name,
        profile_url: `${SITE_URL}/@${maker.username}`,
        headline: maker.headline || null,
        bio: maker.bio || null,
        location: maker.location || null,
        website: maker.website || null,
        twitter_url: maker.twitter_url || null,
        github_url: maker.github_url || null,
        karma_points: Number(maker.karma_points || 0),
        streak_count: Number(maker.streak_count || 0),
        followers_count: Number(maker.followers_count || 0),
        is_verified: Boolean(maker.is_verified),
      },
      launched_products_count: launched.length,
      launched_products: launched.map(formatProductSummary),
    };
  }

  throw new Error(`Unknown tool: ${sanitizeInput(name, 50)}`);
}

async function executeAuthenticatedTool(
  env: Env,
  name: string,
  args: Record<string, any>,
  authHeader: string | null
) {
  const authUser = await getAuthenticatedUser(env, authHeader);

  if (name === 'whoami') {
    const profiles = await supabaseGet(
      env,
      `profiles?select=id,username,full_name,headline,karma_points,streak_count&id=eq.${authUser.id}&limit=1`,
      authUser.jwt
    );
    const launches = await supabaseGet(
      env,
      `products?select=${PRODUCT_SELECT}&maker_id=eq.${authUser.id}&is_deleted=eq.false&order=created_at.desc&limit=20`,
      authUser.jwt
    );
    return {
      account: profiles[0] || { id: authUser.id, email: authUser.email || null },
      managed_launches_count: launches.length,
      managed_launches: launches.map(formatProductSummary),
    };
  }

  if (name === 'preview_or_submit_launch') {
    const nameStr = String(args.name || '').trim().slice(0, 60);
    const taglineStr = String(args.tagline || '').trim().slice(0, 120);
    const websiteRaw = String(args.website_url || '').trim();
    const descriptionStr = String(args.description || '').trim().slice(0, 3000);
    const categoryStr = sanitizeInput(args.category || 'SaaS', 50);
    const pricingType = sanitizeInput(args.pricing_type || 'freemium', 20).toLowerCase();
    const statusStr = String(args.status) === 'scheduled' ? 'scheduled' : 'draft';
    const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
    const istNow = new Date(Date.now() + IST_OFFSET_MS);
    const tomorrowIst = new Date(
      Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate() + 1, 0, 0, 0) - IST_OFFSET_MS
    );
    let scheduledFor: string | null = args.scheduled_for ? sanitizeInput(args.scheduled_for, 30) : null;
    if (statusStr === 'scheduled') {
      const parsed = scheduledFor ? new Date(scheduledFor) : null;
      if (!parsed || Number.isNaN(parsed.getTime()) || parsed < tomorrowIst) {
        scheduledFor = tomorrowIst.toISOString();
      }
    }

    if (nameStr.length < 2 || taglineStr.length < 5) {
      throw new Error('name (>=2 chars) and tagline (>=5 chars) are required');
    }
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(websiteRaw);
      if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
        throw new Error('Invalid protocol');
      }
    } catch {
      throw new Error('website_url must be a valid http(s) URL');
    }

    const preview = {
      name: nameStr,
      tagline: taglineStr,
      website_url: parsedUrl.toString(),
      description: descriptionStr || null,
      tags: categoryStr ? [categoryStr] : ['SaaS'],
      pricing_type: pricingType,
      status: statusStr,
      scheduled_for: scheduledFor,
      maker_id: authUser.id,
    };

    if (args.confirm !== true) {
      return {
        mode: 'preview',
        requires_confirmation: true,
        instruction: 'Show this launch preview to the user and ask for confirmation before calling again with confirm=true.',
        proposed_launch: preview,
      };
    }

    const inserted = await supabaseWrite(env, 'POST', 'products', authUser.jwt, preview);
    return {
      mode: 'committed',
      launch: inserted[0] ? formatProductSummary(inserted[0]) : preview,
    };
  }

  if (name === 'update_my_launch') {
    const rawSlug = sanitizeInput(args.slug, 120);
    if (!rawSlug) throw new Error('slug is required');

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawSlug);
    const existingRows = await supabaseGet(
      env,
      `products?select=id,name,slug,tagline,description,scheduled_for,maker_id&is_deleted=eq.false&${isUuid ? 'id' : 'slug'}=eq.${rawSlug}&limit=1`,
      authUser.jwt
    );
    const existing = existingRows[0];
    if (!existing) throw new Error(`Product not found for "${rawSlug}"`);
    if (existing.maker_id !== authUser.id) throw new Error('Forbidden: you do not own this launch');

    const updates: Record<string, any> = {};
    if (args.tagline !== undefined) updates.tagline = String(args.tagline).trim().slice(0, 120);
    if (args.description !== undefined) updates.description = String(args.description).trim().slice(0, 3000);
    if (args.scheduled_for !== undefined) updates.scheduled_for = sanitizeInput(args.scheduled_for, 30);

    if (Object.keys(updates).length === 0) {
      throw new Error('Provide at least one field to update (tagline, description, scheduled_for)');
    }

    if (args.confirm !== true) {
      return {
        mode: 'preview',
        requires_confirmation: true,
        instruction: 'Show these proposed changes to the user and wait for explicit confirmation before calling again with confirm=true.',
        product: { id: existing.id, name: existing.name, slug: existing.slug },
        current: { tagline: existing.tagline, scheduled_for: existing.scheduled_for },
        proposed_updates: updates,
      };
    }

    const updated = await supabaseWrite(
      env,
      'PATCH',
      `products?id=eq.${existing.id}&maker_id=eq.${authUser.id}`,
      authUser.jwt,
      updates
    );
    return {
      mode: 'committed',
      launch: updated[0] ? formatProductSummary(updated[0]) : { id: existing.id, ...updates },
    };
  }

  throw new Error(`Unknown authenticated tool: ${sanitizeInput(name, 50)}`);
}

const AUTH_TOOLS = new Set(['whoami', 'preview_or_submit_launch', 'update_my_launch']);

async function handleToolCallCached(
  env: Env,
  name: string,
  args: Record<string, any>,
  authHeader: string | null
) {
  if (AUTH_TOOLS.has(name)) {
    return executeAuthenticatedTool(env, name, args, authHeader);
  }
  // Cache public read-only tool results at Cloudflare edge for 300s to minimize Supabase load
  const cache = (caches as unknown as { default?: Cache }).default;
  const cacheKeyUrl = `https://mcp-cache.indihunt.internal/v1/${encodeURIComponent(name)}?args=${encodeURIComponent(JSON.stringify(args || {}))}`;
  if (cache) {
    const hit = await cache.match(cacheKeyUrl);
    if (hit) {
      return hit.json();
    }
  }

  const data = await executeToolUncached(env, name, args);

  if (cache) {
    const resp = new Response(JSON.stringify(data), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=300',
      },
    });
    await cache.put(cacheKeyUrl, resp).catch(() => { });
  }
  return data;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: MCP_HEADERS });
    }

    if (request.method === 'DELETE') {
      return new Response(null, { status: 204, headers: MCP_HEADERS });
    }

    if (request.method === 'GET') {
      const accept = request.headers.get('accept') || '';
      if (accept.includes('text/event-stream') && !accept.includes('application/json')) {
        return new Response(null, {
          status: 405,
          headers: { ...MCP_HEADERS, Allow: 'POST, OPTIONS' },
        });
      }
      return new Response(
        JSON.stringify({
          ...SERVER_INFO,
          protocol: 'Model Context Protocol (Streamable HTTP JSON-RPC 2.0)',
          endpoint: 'https://mcp.indihunt.in',
          tools: TOOLS.map((t) => ({ name: t.name, description: t.description })),
        }),
        { status: 200, headers: MCP_HEADERS }
      );
    }

    if (request.method !== 'POST') {
      return new Response(
        JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Method not allowed' } }),
        { status: 405, headers: MCP_HEADERS }
      );
    }

    const clientIp =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-real-ip') ||
      'unknown';

    const contentLength = Number(request.headers.get('content-length') || '0');
    if (contentLength > MAX_BODY_BYTES) {
      return new Response(
        JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Payload too large' } }),
        { status: 413, headers: MCP_HEADERS }
      );
    }

    const rawText = await request.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return new Response(
        JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Payload too large' } }),
        { status: 413, headers: MCP_HEADERS }
      );
    }

    let body: any;
    try {
      body = JSON.parse(rawText);
    } catch {
      return new Response(
        JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }),
        { status: 400, headers: MCP_HEADERS }
      );
    }

    if (!body || typeof body !== 'object' || body.jsonrpc !== '2.0' || typeof body.method !== 'string') {
      return new Response(
        JSON.stringify({ jsonrpc: '2.0', id: body?.id ?? null, error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request' } }),
        { status: 400, headers: MCP_HEADERS }
      );
    }

    const { id = null, method, params } = body;
    const isToolCall = method === 'tools/call';
    const rl = checkEdgeRateLimit(
      clientIp,
      isToolCall ? 'call' : 'general',
      isToolCall ? RATE_LIMIT_TOOL_CALL : RATE_LIMIT_GENERAL
    );
    if (!rl.allowed) {
      return new Response(
        JSON.stringify({ jsonrpc: '2.0', id, error: { code: -32029, message: 'Rate limit exceeded. Retry shortly.' } }),
        {
          status: 429,
          headers: {
            ...MCP_HEADERS,
            'Retry-After': String(rl.retryAfterSec),
            'X-RateLimit-Limit': String(isToolCall ? RATE_LIMIT_TOOL_CALL : RATE_LIMIT_GENERAL),
            'X-RateLimit-Remaining': '0',
          },
        }
      );
    }

    const sessionId = request.headers.get('mcp-session-id') || `mcp_${crypto.randomUUID()}`;
    const postHeaders: Record<string, string> = {
      ...MCP_HEADERS,
      'Mcp-Session-Id': sessionId,
      'X-RateLimit-Limit': String(isToolCall ? RATE_LIMIT_TOOL_CALL : RATE_LIMIT_GENERAL),
      'X-RateLimit-Remaining': String(rl.remaining),
    };

    try {
      if (method === 'initialize') {
        return new Response(
          JSON.stringify({
            jsonrpc: '2.0',
            id,
            result: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: { tools: { listChanged: false } },
              serverInfo: SERVER_INFO,
            },
          }),
          { status: 200, headers: postHeaders }
        );
      }

      if (method.startsWith('notifications/')) {
        return new Response(null, { status: 202, headers: postHeaders });
      }

      if (method === 'ping') {
        return new Response(JSON.stringify({ jsonrpc: '2.0', id, result: {} }), {
          status: 200,
          headers: postHeaders,
        });
      }

      if (method === 'tools/list') {
        return new Response(JSON.stringify({ jsonrpc: '2.0', id, result: { tools: TOOLS } }), {
          status: 200,
          headers: postHeaders,
        });
      }

      if (method === 'resources/list') {
        return new Response(JSON.stringify({ jsonrpc: '2.0', id, result: { resources: [] } }), {
          status: 200,
          headers: postHeaders,
        });
      }

      if (method === 'prompts/list') {
        return new Response(JSON.stringify({ jsonrpc: '2.0', id, result: { prompts: [] } }), {
          status: 200,
          headers: postHeaders,
        });
      }

      if (method === 'tools/call') {
        const toolName = String(params?.name || '');
        const toolArgs = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {};
        const resultData = await handleToolCallCached(
          env,
          toolName,
          toolArgs,
          request.headers.get('authorization')
        );
        return new Response(
          JSON.stringify({
            jsonrpc: '2.0',
            id,
            result: {
              content: [{ type: 'text', text: JSON.stringify(resultData, null, 2) }],
            },
          }),
          { status: 200, headers: postHeaders }
        );
      }

      return new Response(
        JSON.stringify({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } }),
        { status: 404, headers: postHeaders }
      );
    } catch (err: any) {
      return new Response(
        JSON.stringify({
          jsonrpc: '2.0',
          id,
          error: { code: -32603, message: err?.message || 'Internal error' },
        }),
        { status: 500, headers: postHeaders }
      );
    }
  },
};
