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
 * shortcut: a delete plus an insert between two pages keeps the total and can miss or double a row; page by key if lists change that fast.
 */
export async function readAllPages<T>(
  fetchPage: (from: number, to: number) => PromiseLike<PageResult>,
  pageSize = 1000,
): Promise<T[]> {
  const rows: T[] = [];
  let total: number | null = null;
  do {
    const { data, error, count } = await fetchPage(rows.length, rows.length + pageSize - 1);
    if (error) throw error;
    const page = (data ?? []) as T[];
    if (count === null || (total !== null && count !== total) || (page.length === 0 && rows.length < count)) {
      throw new AppError("unknown", "The list changed while it was being read. Please try again.");
    }
    total = count;
    for (const row of page) rows.push(row);
  } while (rows.length < total);
  return rows;
}
