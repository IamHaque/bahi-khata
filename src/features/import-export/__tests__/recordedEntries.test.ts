import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRecordedEntries } from "../api";

const server = vi.hoisted(() => ({
  rows: [] as Array<{ id: string }>,
  limit: Infinity,
  failFrom: null as number | null,
  calls: [] as Array<[string, ...unknown[]]>,
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: (table: string) => {
      server.calls.push(["from", table]);
      let counted = false;
      const chain = {
        select: (columns: string, options?: { count?: string }) => {
          server.calls.push(["select", columns, options]);
          counted = options?.count === "exact";
          return chain;
        },
        eq: (...args: unknown[]) => (server.calls.push(["eq", ...args]), chain),
        neq: (...args: unknown[]) => (server.calls.push(["neq", ...args]), chain),
        in: (...args: unknown[]) => (server.calls.push(["in", ...args]), chain),
        is: (...args: unknown[]) => (server.calls.push(["is", ...args]), chain),
        gte: (...args: unknown[]) => (server.calls.push(["gte", ...args]), chain),
        lt: (...args: unknown[]) => (server.calls.push(["lt", ...args]), chain),
        order: (...args: unknown[]) => (server.calls.push(["order", ...args]), chain),
        range: async (from: number, to: number) => {
          if (server.failFrom !== null && from >= server.failFrom) {
            return { data: null, error: { message: "boom" }, count: null };
          }
          return {
            data: server.rows.slice(from, Math.min(to + 1, from + server.limit)),
            error: null,
            count: counted ? server.rows.length : null,
          };
        },
      };
      return chain;
    },
  },
}));

const range = { start: "2024-01-04T18:00:00.000Z", end: "2024-01-20T18:00:00.000Z" };
const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `t${i}` }));

beforeEach(() => {
  server.rows = [];
  server.limit = Infinity;
  server.failFrom = null;
  server.calls = [];
});

describe("getRecordedEntries", () => {
  it("reads the business's entries in the date range, whatever their status or source", async () => {
    server.rows = rows(1);

    await expect(getRecordedEntries("b1", range)).resolves.toEqual(rows(1));

    expect(server.calls).toEqual([
      ["from", "transactions"],
      ["select", "id, customer_id, type, amount, occurred_at, note, status, source", { count: "exact" }],
      ["eq", "business_id", "b1"],
      ["gte", "occurred_at", range.start],
      ["lt", "occurred_at", range.end],
      ["order", "occurred_at", { ascending: true }],
      ["order", "id", { ascending: true }],
    ]);
  });

  it("returns every row under a server limit of 2", async () => {
    server.rows = rows(5);
    server.limit = 2;

    await expect(getRecordedEntries("b1", range)).resolves.toEqual(rows(5));
  });

  it("rejects as a whole when page 2 fails", async () => {
    server.rows = rows(5);
    server.limit = 2;
    server.failFrom = 1;

    await expect(getRecordedEntries("b1", range)).rejects.toMatchObject({ name: "AppError" });
  });
});
