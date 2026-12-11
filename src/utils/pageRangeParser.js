/**
 * Parse and validate a page range string such as "1-3, 5, 7-9".
 * Returns 1-based page numbers and grouped ranges for split operations.
 *
 * @param {string} input
 * @param {number} totalPages
 * @returns {{
 *   valid: boolean,
 *   pages: number[],
 *   groups: number[][],
 *   error: string | null
 * }}
 */
export function parsePageRanges(input, totalPages) {
  if (!totalPages || totalPages < 1) {
    return { valid: false, pages: [], groups: [], error: 'Document has no pages.' };
  }

  const trimmed = (input || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      pages: [],
      groups: [],
      error: `Enter page numbers or ranges (e.g., 1-3, 5). Max page is ${totalPages}.`,
    };
  }

  const tokens = trimmed
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return { valid: false, pages: [], groups: [], error: 'Invalid page range format.' };
  }

  const allPagesSet = new Set();
  const orderedPages = [];
  const groups = [];

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const pageNum = Number(token);
      if (pageNum < 1 || pageNum > totalPages) {
        return {
          valid: false,
          pages: [],
          groups: [],
          error: `Page ${pageNum} is out of bounds (document has ${totalPages} pages).`,
        };
      }
      groups.push([pageNum]);
      if (!allPagesSet.has(pageNum)) {
        allPagesSet.add(pageNum);
        orderedPages.push(pageNum);
      }
      continue;
    }

    const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (!rangeMatch) {
      return {
        valid: false,
        pages: [],
        groups: [],
        error: `Invalid range token "${token}". Use formats like "1-3, 5, 7-9".`,
      };
    }

    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);

    if (start < 1 || end > totalPages) {
      return {
        valid: false,
        pages: [],
        groups: [],
        error: `Range "${token}" is out of bounds (1-${totalPages}).`,
      };
    }

    if (start > end) {
      return {
        valid: false,
        pages: [],
        groups: [],
        error: `Range "${token}" has a start page greater than its end page.`,
      };
    }

    const group = [];
    for (let p = start; p <= end; p += 1) {
      group.push(p);
      if (!allPagesSet.has(p)) {
        allPagesSet.add(p);
        orderedPages.push(p);
      }
    }
    groups.push(group);
  }

  return { valid: true, pages: orderedPages, groups, error: null };
}
