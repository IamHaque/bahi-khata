import { describe, it, expect, vi, beforeEach } from "vitest";
import { getBusinessImpact } from "../api";

// The delete dialog's counts (S-19): which column each table is counted
// by, and which rows are counted.

const state = vi.hoisted(() => ({
  queries: [] as Array<{ table: string; column: string; filters: unknown[][] }>,
  failing: null as string | null,
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: (table: string) => ({
      select: (column: string) => {
        const query = { table, column, filters: [] as unknown[][] };
        state.queries.push(query);
        const chain = {
          eq: (...args: unknown[]) => {
            query.filters.push(args);
            return chain;
          },
          then: (
            onFulfilled: (value: unknown) => unknown,
            onRejected?: (reason: unknown) => unknown,
          ) =>
            Promise.resolve(
              state.failing === table
                ? { count: null, error: { code: "42703", message: "no such column" } }
                : { count: 2, error: null },
            ).then(onFulfilled, onRejected),
        };
        return chain;
      },
    }),
  },
}));

const queryFor = (table: string) => state.queries.find((q) => q.table === table);

beforeEach(() => {
  state.queries = [];
  state.failing = null;
});

describe("getBusinessImpact", () => {
  it("counts members by user_id, never id", async () => {
    await getBusinessImpact("b1");

    expect(queryFor("business_members")?.column).toBe("user_id");
  });

  it("counts only pending invitations", async () => {
    await getBusinessImpact("b1");

    expect(queryFor("business_invitations")?.filters).toEqual([
      ["business_id", "b1"],
      ["status", "pending"],
    ]);
  });

  it("rejects when one count fails", async () => {
    state.failing = "business_members";

    await expect(getBusinessImpact("b1")).rejects.toThrow();
  });
});
