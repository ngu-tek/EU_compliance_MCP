/**
 * Shared FTS5 query escaping for SQLite full-text search.
 */

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at',
  'to', 'for', 'of', 'with', 'by',
]);

// References such as "765/2006" or "EBA/GL/2024/15".
const SLASH_REFERENCE = /[\p{L}\p{N}]+(?:\/[\p{L}\p{N}]+)+/gu;

/**
 * Escape special FTS5 query characters and build optimal search query for SQLite.
 * Slash references become phrase queries, so "765/2006" matches the tokens "765 2006".
 */
export function escapeFts5Query(query: string): string {
  const phrases = (query.match(SLASH_REFERENCE) ?? []).map((ref) => `"${ref.split('/').join(' ')}"`);
  const words = query
    .replace(SLASH_REFERENCE, ' ')
    .replace(/[*+^():.§/|;=~!@#$%&\\{}[\],<>]/g, '')
    .replace(/['"]/g, '')
    .replace(/-/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word.toLowerCase()));

  if (phrases.length + words.length === 0) return '';
  if (phrases.length + words.length <= 3) return [...phrases, ...words].join(' ');
  return [...phrases, ...words.map((word) => `${word}*`)].join(' OR ');
}
