import { NextRequest, NextResponse } from 'next/server';
import { CATEGORY_REGISTRY } from '@/lib/categoryMatcher';

export const dynamic = 'force-dynamic';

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

const SITE_URL = 'https://indihunt.in';
const PROTOCOL_VERSION = '2025-03-26';

const MCP_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, Authorization',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id',
  'Cache-Control': 'no-store',
};

const SERVER_INFO = {
  name: 'indihunt-mcp',
  version: '1.0.0',
  description: 'IndiHunt Software Registry MCP Server — discover indie SaaS, AI tools, developer tools, and verified launches.',
};

const TOOLS = [
  {
    name: 'search_products',
    description: 'Search IndiHunt software products by keyword, category, or pricing type. Returns verified product listings, upvotes, pricing, and links.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search keyword (e.g. "invoicing", "ai code editor", "crm")' },
        category: { type: 'string', description: 'Optional category slug or name (e.g. "ai-agents", "developer-tools", "saas")' },
        pricing_type: { type: 'string', enum: ['free', 'freemium', 'paid', 'open_source'], description: 'Optional pricing filter' },
        limit: { type: 'number', description: 'Max results to return (1-25, default 10)' },
      },
    },
  },
  {
    name: 'get_product',
    description: 'Get detailed information about a specific product on IndiHunt by its slug or UUID, including description, pricing, maker, and reviews.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Product slug (e.g. "sheet-music-to-midi") or product UUID' },
      },
      required: ['slug'],
    },
  },
  {
    name: 'get_top_products',
    description: 'Get top-ranked products on IndiHunt for a given period (today, week, month, all_time) and optional category.',
    inputSchema: {
      type: 'object',
      properties: {
        period: { type: 'string', enum: ['today', 'week', 'month', 'all_time'], description: 'Timeframe (default "month")' },
        category: { type: 'string', description: 'Optional category name or slug' },
        limit: { type: 'number', description: 'Max results to return (1-25, default 10)' },
      },
    },
  },
  {
    name: 'get_product_alternatives',
    description: 'Find alternative and competing software products for a given product on IndiHunt.',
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
    name: 'list_categories',
    description: 'List all official software categories on IndiHunt with their slugs and URLs.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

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
    is_open_source: !!p.is_open_source,
    country: p.country || null,
    tags: p.tags || [],
    upvotes_count: p.upvotes_count || 0,
    comments_count: p.comments_count || 0,
    featured: !!p.featured,
    created_at: p.created_at,
    maker: p.maker ? {
      username: p.maker.username,
      full_name: p.maker.full_name,
      profile_url: `${SITE_URL}/@${p.maker.username}`,
    } : null,
  };
}

async function handleToolCall(name: string, args: Record<string, any> = {}) {
  const PRODUCT_COLS = 'id,name,slug,tagline,website_url,tags,status,created_at,upvotes_count,comments_count,featured,country,pricing_type,is_open_source,maker:profiles!maker_id(username,full_name)';

  if (name === 'list_categories') {
    const categories = Object.values(CATEGORY_REGISTRY).map(c => ({
      name: c.name,
      slug: c.slug,
      url: `${SITE_URL}/categories/${c.slug}`,
      aliases: c.aliases.slice(0, 5),
    }));
    return { categories, total: categories.length };
  }

  const [{ createPublicSupabaseClient }, { getCachedData, setCachedData }] = await Promise.all([
    import('@/lib/supabase/server'),
    import('@/lib/redis'),
  ]);
  const supabase = createPublicSupabaseClient();

  if (name === 'search_products') {
    const queryStr = String(args.query || '').trim();
    const category = String(args.category || '').trim();
    const pricingType = String(args.pricing_type || '').trim().toLowerCase();
    const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 25);

    const cacheKey = `mcp:search:${queryStr}:${category}:${pricingType}:${limit}`;
    const cached = await getCachedData<any>(cacheKey);
    if (cached) return cached;

    let q = supabase
      .from('products')
      .select(PRODUCT_COLS)
      .eq('is_deleted', false)
      .in('status', ['live', 'published'])
      .order('upvotes_count', { ascending: false })
      .limit(limit);

    if (queryStr) {
      const safe = queryStr.replace(/[%,()*\\]/g, ' ').trim();
      if (safe) {
        q = q.or(`name.ilike.%${safe}%,tagline.ilike.%${safe}%`);
      }
    }
    if (category && category.toLowerCase() !== 'all') {
      const matchedCat = Object.values(CATEGORY_REGISTRY).find(
        c => c.slug === category.toLowerCase() || c.name.toLowerCase() === category.toLowerCase() || c.aliases.includes(category.toLowerCase())
      );
      const tagToMatch = matchedCat ? matchedCat.name : category;
      q = q.contains('tags', [tagToMatch]);
    }
    if (pricingType === 'open_source') {
      q = q.eq('is_open_source', true);
    } else if (['free', 'freemium', 'paid'].includes(pricingType)) {
      q = q.ilike('pricing_type', pricingType);
    }

    const { data, error } = await q;
    if (error) throw new Error(error.message);
    const result = { products: (data || []).map(formatProductSummary), count: (data || []).length };
    await setCachedData(cacheKey, result, 60);
    return result;
  }

  if (name === 'get_product') {
    const rawSlug = String(args.slug || '').toLowerCase().trim();
    if (!rawSlug) throw new Error('slug is required');

    const cacheKey = `mcp:product:${rawSlug}`;
    const cached = await getCachedData<any>(cacheKey);
    if (cached) return cached;

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawSlug);
    const query = supabase
      .from('products')
      .select('id,name,slug,tagline,description,website_url,tags,status,created_at,upvotes_count,comments_count,quality_score,featured,country,pricing_type,is_open_source,maker:profiles!maker_id(username,full_name,headline)')
      .eq('is_deleted', false);

    const { data: prod } = isUuid
      ? await query.eq('id', rawSlug).maybeSingle()
      : await query.eq('slug', rawSlug).limit(1).maybeSingle();

    if (!prod) {
      return { error: `Product "${rawSlug}" not found on IndiHunt.` };
    }

    const { data: reviews } = await supabase
      .from('reviews')
      .select('rating, comment, created_at, user:profiles!user_id(username, full_name)')
      .eq('product_id', prod.id)
      .order('created_at', { ascending: false })
      .limit(5);

    const slug = (prod as any).slug || toProductSlug(prod.name);
    const result = {
      ...formatProductSummary(prod),
      description: prod.description,
      quality_score: prod.quality_score || null,
      recent_reviews: reviews || [],
      alternatives_url: `${SITE_URL}/products/${slug}/alternatives`,
    };
    await setCachedData(cacheKey, result, 120);
    return result;
  }

  if (name === 'get_top_products') {
    const period = String(args.period || 'month').toLowerCase();
    const category = String(args.category || '').trim();
    const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 25);

    const cacheKey = `mcp:top:${period}:${category}:${limit}`;
    const cached = await getCachedData<any>(cacheKey);
    if (cached) return cached;

    const now = new Date();
    let since: string | null = null;
    if (period === 'today') {
      since = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    } else if (period === 'week') {
      since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    } else if (period === 'month') {
      since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
    }

    let q = supabase
      .from('products')
      .select(PRODUCT_COLS)
      .eq('is_deleted', false)
      .in('status', ['live', 'published'])
      .order('upvotes_count', { ascending: false })
      .limit(limit);

    if (since) q = q.gte('created_at', since);
    if (category && category.toLowerCase() !== 'all') {
      const matchedCat = Object.values(CATEGORY_REGISTRY).find(
        c => c.slug === category.toLowerCase() || c.name.toLowerCase() === category.toLowerCase()
      );
      q = q.contains('tags', [matchedCat ? matchedCat.name : category]);
    }

    const { data, error } = await q;
    if (error) throw new Error(error.message);
    const result = { period, products: (data || []).map(formatProductSummary), count: (data || []).length };
    await setCachedData(cacheKey, result, 60);
    return result;
  }

  if (name === 'get_product_alternatives') {
    const rawSlug = String(args.slug || '').toLowerCase().trim();
    if (!rawSlug) throw new Error('slug is required');
    const limit = Math.min(Math.max(Number(args.limit) || 8, 1), 15);

    const { data: prod } = await supabase
      .from('products')
      .select('id, name, tags')
      .eq('is_deleted', false)
      .eq('slug', rawSlug)
      .limit(1)
      .maybeSingle();

    if (!prod) return { error: `Product "${rawSlug}" not found.` };

    const primaryTag = Array.isArray(prod.tags) && prod.tags.length > 0 ? prod.tags[0] : null;
    let q = supabase
      .from('products')
      .select(PRODUCT_COLS)
      .eq('is_deleted', false)
      .in('status', ['live', 'published'])
      .neq('id', prod.id)
      .order('upvotes_count', { ascending: false })
      .limit(limit);

    if (primaryTag) q = q.contains('tags', [primaryTag]);
    const { data: alts } = await q;

    return {
      product: prod.name,
      matched_category: primaryTag,
      alternatives: (alts || []).map(formatProductSummary),
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: MCP_HEADERS });
}

export async function GET(request: NextRequest) {
  const accept = request.headers.get('accept') || '';
  if (accept.includes('text/html') && !accept.includes('application/json')) {
    return NextResponse.redirect(`${SITE_URL}/mcp-server`, 307);
  }
  // Per MCP Streamable HTTP spec (2025-03-26), if the client requests an SSE
  // stream on GET and the server does not offer SSE, return 405 Method Not Allowed.
  if (accept.includes('text/event-stream') && !accept.includes('application/json')) {
    return new NextResponse(null, {
      status: 405,
      headers: {
        ...MCP_HEADERS,
        Allow: 'POST, OPTIONS',
      },
    });
  }

  return NextResponse.json(
    {
      ...SERVER_INFO,
      protocol: 'Model Context Protocol (Streamable HTTP JSON-RPC 2.0)',
      endpoint: `${SITE_URL}/mcp`,
      tools: TOOLS.map(t => ({ name: t.name, description: t.description })),
    },
    { status: 200, headers: MCP_HEADERS }
  );
}

export async function DELETE() {
  return new NextResponse(null, { status: 204, headers: MCP_HEADERS });
}

export async function POST(request: NextRequest) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } },
      { status: 400, headers: MCP_HEADERS }
    );
  }

  const { id = null, method, params } = body || {};
  const sessionId = request.headers.get('mcp-session-id') || `mcp_${crypto.randomUUID()}`;
  const postHeaders = {
    ...MCP_HEADERS,
    'Mcp-Session-Id': sessionId,
  };

  try {
    if (method === 'initialize') {
      return NextResponse.json(
        {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: PROTOCOL_VERSION,
            capabilities: {
              tools: { listChanged: false },
            },
            serverInfo: SERVER_INFO,
          },
        },
        { status: 200, headers: postHeaders }
      );
    }

    // JSON-RPC notifications (no id, or notifications/*) must return 202 Accepted with empty body per Streamable HTTP spec
    if (typeof method === 'string' && method.startsWith('notifications/')) {
      return new NextResponse(null, { status: 202, headers: postHeaders });
    }

    if (method === 'ping') {
      return NextResponse.json({ jsonrpc: '2.0', id, result: {} }, { status: 200, headers: postHeaders });
    }

    if (method === 'tools/list') {
      return NextResponse.json(
        { jsonrpc: '2.0', id, result: { tools: TOOLS } },
        { status: 200, headers: postHeaders }
      );
    }

    if (method === 'resources/list') {
      return NextResponse.json(
        { jsonrpc: '2.0', id, result: { resources: [] } },
        { status: 200, headers: postHeaders }
      );
    }

    if (method === 'prompts/list') {
      return NextResponse.json(
        { jsonrpc: '2.0', id, result: { prompts: [] } },
        { status: 200, headers: postHeaders }
      );
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};
      const resultData = await handleToolCall(toolName, toolArgs);
      return NextResponse.json(
        {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(resultData, null, 2) }],
          },
        },
        { status: 200, headers: postHeaders }
      );
    }

    return NextResponse.json(
      { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } },
      { status: 404, headers: postHeaders }
    );
  } catch (err: any) {
    return NextResponse.json(
      { jsonrpc: '2.0', id, error: { code: -32603, message: err?.message || 'Internal error' } },
      { status: 500, headers: postHeaders }
    );
  }
}
