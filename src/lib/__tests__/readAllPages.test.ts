import { describe, it, expect } from "vitest";
import { readAllPages, type PageResult } from "@/lib/readAllPages";

const numbers = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** A server that never returns more than `limit` rows per request. */
function server(rows: number[], limit = Infinity) {
  const starts: number[] = [];
  const fetchPage = async (from: number, to: number): Promise<PageResult> => {
    starts.push(from);
    return {
      data: rows.slice(from, Math.min(to + 1, from + limit)),
      error: null,
      count: rows.length,
    };
  };
  return { fetchPage, starts };
}

/** Answers with the given pages, one per request. */
function scripted(...pages: PageResult[]) {
  return async () => pages.shift()!;
}

const page = (data: number[], count: number | null): PageResult => ({
  data,
  error: null,
  count,
});

describe("readAllPages", () => {
  it("returns every row once, in order, under a server limit of 2", async () => {
    const { fetchPage, starts } = server(numbers(5), 2);
    await expect(readAllPages(fetchPage)).resolves.toEqual(numbers(5));
    expect(starts).toEqual([0, 1, 2, 3]);
  });

  it("does not take a page shorter than requested as the end", async () => {
    const { fetchPage } = server(numbers(7), 3);
    await expect(readAllPages(fetchPage, 5)).resolves.toEqual(numbers(7));
  });

  it("costs one request for a short list", async () => {
    const { fetchPage, starts } = server(numbers(3));
    await expect(readAllPages(fetchPage)).resolves.toEqual(numbers(3));
    expect(starts).toEqual([0]);
  });

  it("returns [] after one request for an empty list", async () => {
    const { fetchPage, starts } = server([]);
    await expect(readAllPages(fetchPage)).resolves.toEqual([]);
    expect(starts).toEqual([0]);
  });

  it("rejects with the error of a failed later page", async () => {
    const error = { message: "boom" };
    const fetchPage = scripted(page([1, 2], 4), { data: null, error, count: null });
    await expect(readAllPages(fetchPage)).rejects.toBe(error);
  });

  it("rejects when the total changes between pages", async () => {
    const fetchPage = scripted(page([1, 2], 5), page([2, 3], 6));
    await expect(readAllPages(fetchPage)).rejects.toThrow("The list changed");
  });

  it("rejects an empty page before the total", async () => {
    const fetchPage = scripted(page([1, 2], 5), page([], 5));
    await expect(readAllPages(fetchPage)).rejects.toThrow("The list changed");
  });

  it("rejects when a delete and an insert move the rows between pages", async () => {
    const rows = numbers(5);
    const { fetchPage } = server(rows, 2);
    const changing = async (from: number, to: number) => {
      const answer = await fetchPage(from, to);
      if (from === 0) rows.splice(0, rows.length, 2, 3, 4, 5, 6);
      return answer;
    };
    await expect(readAllPages(changing)).rejects.toThrow("The list changed");
  });

  it("keeps reading when both happened before the edge", async () => {
    const rows = numbers(5);
    const { fetchPage } = server(rows, 2);
    const changing = async (from: number, to: number) => {
      const answer = await fetchPage(from, to);
      if (from === 0) rows.splice(0, 1, 0);
      return answer;
    };
    await expect(readAllPages(changing)).resolves.toEqual(numbers(5));
  });

  it("rejects a page that holds only the repeated row", async () => {
    const fetchPage = scripted(page([1, 2], 5), page([2], 5));
    await expect(readAllPages(fetchPage)).rejects.toThrow("The list changed");
  });

  it("rejects a missing count", async () => {
    await expect(readAllPages(scripted(page([1], null)))).rejects.toThrow("The list changed");
  });
});
