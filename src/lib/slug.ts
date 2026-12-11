export function getProductSlug(name: string): string {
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
