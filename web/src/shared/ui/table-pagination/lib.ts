export type PageItem = number | 'ellipsis-start' | 'ellipsis-end';

/**
 * The page buttons to show: first, last, and the current page ±`siblings`, with
 * ellipses for the gaps. Once there are enough pages, the count of items stays fixed,
 * so the controls don't shift while paging.
 *
 *   getPageItems(5, 12) -> [1, 'ellipsis-start', 4, 5, 6, 'ellipsis-end', 12]
 */
export function getPageItems(page: number, totalPages: number, siblings = 1): PageItem[] {
  // first + last + current + siblings + 2 ellipses
  const maxItems = 2 * siblings + 5;
  if (totalPages <= maxItems) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const start = Math.max(2, Math.min(page - siblings, totalPages - 2 * siblings - 2));
  const end = Math.min(totalPages - 1, Math.max(page + siblings, 2 * siblings + 3));

  const items: PageItem[] = [1];
  if (start > 2) items.push('ellipsis-start');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < totalPages - 1) items.push('ellipsis-end');
  items.push(totalPages);
  return items;
}

export const getTotalPages = (totalCount: number, pageSize: number) =>
  Math.max(1, Math.ceil(totalCount / pageSize));
