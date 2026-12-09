// Scraper & Bot Protection Utility

const KNOWN_SCRAPER_USER_AGENTS = [
  'curl',
  'python-requests',
  'python-urllib',
  'httpx',
  'scrapy',
  'phantomjs',
  'selenium',
  'puppeteer',
  'playwright',
  'go-http-client',
  'node-fetch',
  'axios',
  'libwww-perl',
  'bytespider',
  'mj12bot',
  'ahrefsbot',
  'ahrefssiteaudit',
  'semrushbot',
  'dotbot',
  'epochal-search',
  'petalbot',
  'meta-webindexer',
  'meta-externalagent',
  'meta-externalfetcher',
  'ccbot',
  'yandexbot',
  'baiduspider',
  'ia_archiver',
  'amazonbot',
  'dataforseobot',
  'serpstatbot',
  'blexbot',
  'sogou',
  'rogue-scraper'
];

const SEARCH_ENGINE_BOTS = [
  'googlebot',
  'bingbot',
  'applebot',
  'duckduckbot',
];

const SOCIAL_PREVIEW_BOTS = [
  'twitterbot',
  'facebookexternalhit',
  'linkedinbot',
  'slackbot-linkexpanding',
  'whatsapp',
  'telegrambot',
];

// Content-policy decision: allow AI search/assistant crawlers (aligned with robots.txt).
// Remove entries here if you decide to disallow AI crawlers site-wide.
const AI_CRAWLERS = [
  'gptbot',
  'chatgpt-user',
  'oai-searchbot',
  'perplexitybot',
  'claudebot',
  'anthropic-ai',
];

const LEGITIMATE_SEO_BOTS = [
  ...SEARCH_ENGINE_BOTS,
  ...SOCIAL_PREVIEW_BOTS,
  ...AI_CRAWLERS,
];

export type BotReasonCode =
  | 'MISSING_UA'
  | 'CLAIMED_SEO_UA_UNVERIFIED'
  | 'KNOWN_SCRAPER_UA'
  | 'HEADLESS_BROWSER';

export interface BotCheckResult {
  isBot: boolean;
  isLegitimateSeoBot: boolean;
  reason?: BotReasonCode;
}

export function detectBotOrScraper(userAgent: string | null): BotCheckResult {
  if (!userAgent?.trim()) {
    return { isBot: true, isLegitimateSeoBot: false, reason: 'MISSING_UA' };
  }

  const uaLower = userAgent.toLowerCase();

  // Check scraper and headless signatures first so appending "Googlebot" to a
  // curl/headless UA cannot bypass the blocklist.
  if (KNOWN_SCRAPER_USER_AGENTS.some((bot) => uaLower.includes(bot))) {
    return { isBot: true, isLegitimateSeoBot: false, reason: 'KNOWN_SCRAPER_UA' };
  }

  if (uaLower.includes('headlesschrome') || uaLower.includes('webdriver')) {
    return { isBot: true, isLegitimateSeoBot: false, reason: 'HEADLESS_BROWSER' };
  }

  // Note: User-Agent alone is spoofable; full crawler verification requires
  // reverse-DNS + forward-confirming IP lookup (or Cloudflare Verified Bots WAF).
  if (LEGITIMATE_SEO_BOTS.some((seoBot) => uaLower.includes(seoBot))) {
    return { isBot: false, isLegitimateSeoBot: true, reason: 'CLAIMED_SEO_UA_UNVERIFIED' };
  }

  return { isBot: false, isLegitimateSeoBot: false };
}
