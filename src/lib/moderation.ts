export function checkContentViolation(text: string): { hasViolation: boolean; message?: string } {
  if (!text) return { hasViolation: false };

  const linkRegex = /(https?:\/\/[^\s]+|www\.[^\s]+|\.com\b|\.net\b|\.org\b|\.io\b|\.co\b)/i;

  const spamKeywords = [
    'buy now', 'discount code', 'promo code', 'special offer', 'limited offer',
    'get rich', 'earn money', 'cryptocurrency investment', 'click here',
    'visit my website', 'visit our site', 'free giveaway', 'make money fast',
    'subscribe to', 'check out my channel',
  ];

  if (linkRegex.test(text)) {
    return {
      hasViolation: true,
      message: 'Community Guidelines Violation: Links or external website references are not allowed in comments or discussion replies.',
    };
  }

  const lowercaseText = text.toLowerCase();
  for (const kw of spamKeywords) {
    if (lowercaseText.includes(kw)) {
      return {
        hasViolation: true,
        message: `Community Guidelines Violation: Your message contains promotional phrasing ("${kw}") which resembles advertising. Advertisements are not allowed.`,
      };
    }
  }

  return { hasViolation: false };
}
