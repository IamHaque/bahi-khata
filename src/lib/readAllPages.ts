import { AppError } from "./AppError";

export interface PageResult {
  data: unknown;
  error: unknown;
  count: number | null;
}

/**
 * Reads a whole list, whatever the server's row limit is. The caller's
 * query must ask for an exact count and order by something unique.
 * Fails as a whole: a short list that looks complete is worse than an error.
 * Each page starts on the last `overlap` rows already read: a delete plus
 * an insert keeps the total, but moves the row on that edge.
 */
export async function readAllPages<T>(
  fetchPage: (from: number, to: number) => PromiseLike<PageResult>,
  pageSize = 1000,
  overlap = 1,
): Promise<T[]> {
  const rows: T[] = [];
  let total: number | null = null;
  do {
    const again = Math.min(overlap, rows.length);
    const from = rows.length - again;
    const { data, error, count } = await fetchPage(from, from + pageSize - 1);
    if (error) throw error;
    const page = (data ?? []) as T[];
    if (
      count === null ||
      (total !== null && count !== total) ||
      (again > 0 && JSON.stringify(page[0]) !== JSON.stringify(rows[rows.length - 1])) ||
      (page.length <= again && rows.length < count)
    ) {
      throw new AppError("unknown", "The list changed while it was being read. Please try again.");
    }
    total = count;
    for (const row of page.slice(again)) rows.push(row);
  } while (rows.length < total);
  return rows;
}
