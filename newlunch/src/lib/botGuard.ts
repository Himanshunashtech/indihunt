const ALLOWED_SEARCH_BOTS = /(googlebot|bingbot)/i

const BLOCKED_BOTS_AND_AI =
  /(gptbot|chatgpt-user|oai-searchbot|claudebot|claude-web|anthropic-ai|perplexitybot|perplexity-user|google-extended|ccbot|bytespider|amazonbot|applebot-extended|meta-externalagent|facebookbot|diffbot|cohere-ai|youbot|duckassistbot|ai2bot|imagesiftbot|omgilibot|timpibot|webzio-extended|semrushbot|ahrefsbot|mj12bot|dotbot|ia_archiver|headlesschrome|phantomjs|puppeteer|playwright|selenium|scrapy|python-requests|curl\/|wget\/)/i

export const isBlockedBotOrAI = (): boolean => {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  if (ALLOWED_SEARCH_BOTS.test(ua)) return false
  return BLOCKED_BOTS_AND_AI.test(ua)
}
