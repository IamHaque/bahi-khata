import { describe, it, expect, vi, beforeEach } from "vitest";
import { deleteTransaction } from "@/features/transactions/api";
import { deleteCustomerPermanently } from "@/features/customers/api";
import { listDeletionLog, restoreDeleted, purgeDeletionLog, exportDeletionLog } from "../api";
import { AppError } from "@/lib/AppError";

// v3 (S-52) — the deletion API layer: the delete RPCs return the
// deletion_log id, the log read is scoped/filtered/name-resolved, and
// restore maps its errors through toAppError. Same supabase chain mock
// as businessScoping.test.ts.

interface Call {
  method: string;
  args: unknown[];
}

const state = vi.hoisted(() => ({
  chains: [] as Call[][],
  resolveValue: null as unknown,
  // Successive resolves: the log rows first, the profiles lookup second.
  resolveQueue: [] as unknown[],
  rpcCalls: [] as Array<{ fn: string; args: Record<string, unknown> }>,
  rpcValue: null as unknown,
  rpcError: null as { code: string; message: string } | null,
  // R6: whole tables for the paged reads, cut at the server's row limit.
  tables: {} as Record<string, Array<Record<string, unknown>>>,
  serverLimit: 1000,
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    rpc: vi.fn(async (fn: string, args: Record<string, unknown>) => {
      state.rpcCalls.push({ fn, args });
      if (state.rpcError) return { data: null, error: state.rpcError };
      return { data: state.rpcValue, error: null };
    }),
    from: vi.fn((table: string) => {
      const calls: Call[] = [];
      calls.push({ method: "from", args: [table] });
      state.chains.push(calls);
      // A count comes back only when the query asked for one.
      let counted = false;
      let range: [number, number] | null = null;
      let ids: unknown[] | null = null;
      const chain = {
        select: (...args: unknown[]) => {
          calls.push({ method: "select", args });
          counted = (args[1] as { count?: string } | undefined)?.count === "exact";
          return chain;
        },
        eq: (...args: unknown[]) => {
          calls.push({ method: "eq", args });
          return chain;
        },
        is: (...args: unknown[]) => {
          calls.push({ method: "is", args });
          return chain;
        },
        in: (...args: unknown[]) => {
          calls.push({ method: "in", args });
          ids = args[1] as unknown[];
          return chain;
        },
        order: (...args: unknown[]) => {
          calls.push({ method: "order", args });
          return chain;
        },
        limit: (...args: unknown[]) => {
          calls.push({ method: "limit", args });
          return chain;
        },
        range: (from: number, to: number) => {
          calls.push({ method: "range", args: [from, to] });
          range = [from, to];
          return chain;
        },
        // Awaitable chain: a table if the test set one, else one queued value per query.
        then: (
          onFulfilled?: (value: { data: unknown; error: null; count: number | null }) => unknown,
          onRejected?: (reason: unknown) => unknown,
        ) => {
          const value =
            state.tables[table]?.filter((row) => !ids || ids.includes(row.id)) ??
            (state.resolveQueue.length > 0 ? state.resolveQueue.shift() : state.resolveValue);
          const rows = Array.isArray(value) ? value : null;
          const data =
            rows && range
              ? rows.slice(range[0], Math.min(range[1] + 1, range[0] + state.serverLimit))
              : value;
          const count = rows && counted ? rows.length : null;
          return Promise.resolve({ data, error: null, count }).then(onFulfilled, onRejected);
        },
      };
      return chain;
    }),
  },
}));

const logRow = {
  id: "log-1",
  business_id: "b1",
  entity_type: "transaction",
  entity_id: "t1",
  label: "Charge ₹500.00 · Rahim Uddin",
  summary: { amount: 50000, type: "charge", customer_name: "Rahim Uddin" },
  reason: "duplicate",
  deleted_by: "u1",
  deleted_at: "2026-10-20T10:00:00+00:00",
  restored_at: null,
  restored_by: null,
};

describe("deletion API (S-52)", () => {
  beforeEach(() => {
    state.chains.length = 0;
    state.resolveValue = null;
    state.resolveQueue.length = 0;
    state.rpcCalls.length = 0;
    state.rpcValue = null;
    state.rpcError = null;
    state.tables = {};
    state.serverLimit = 1000;
  });

  it("deleteTransaction calls the v3 RPC with the reason and resolves the log id", async () => {
    state.rpcValue = "log-1";
    const logId = await deleteTransaction("t1", "b1", "duplicate");
    expect(state.rpcCalls).toEqual([
      {
        fn: "delete_transaction",
        args: {
          p_transaction_id: "t1",
          p_business_id: "b1",
          p_reason: "duplicate",
        },
      },
    ]);
    expect(logId).toBe("log-1");
  });

  it("deleteCustomerPermanently resolves the log id for Undo", async () => {
    state.rpcValue = "log-9";
    const logId = await deleteCustomerPermanently("c1", "b1");
    expect(state.rpcCalls).toEqual([
      {
        fn: "delete_customer_permanently",
        args: { p_customer_id: "c1", p_business_id: "b1" },
      },
    ]);
    expect(logId).toBe("log-9");
  });

  it("restoreDeleted passes the log id and returns the database report", async () => {
    state.rpcValue = { status: "ok", restored: 3 };
    const report = await restoreDeleted("log-1");
    expect(state.rpcCalls).toEqual([
      { fn: "restore_deleted", args: { p_log_id: "log-1" } },
    ]);
    expect(report).toEqual({ status: "ok", restored: 3 });
  });

  it("restoreDeleted maps SQLSTATE 55000 to a conflict AppError with the database message", async () => {
    state.rpcError = { code: "55000", message: "Restore the customer first." };
    const err = await restoreDeleted("log-1").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).code).toBe("conflict");
    expect((err as AppError).message).toBe("Restore the customer first.");
  });

  it("listDeletionLog is business-scoped and hides restored rows by default", async () => {
    state.resolveQueue = [[], []];
    await listDeletionLog("b1");
    const calls = state.chains[0]!;
    expect(calls).toContainEqual({ method: "eq", args: ["business_id", "b1"] });
    expect(calls).toContainEqual({ method: "is", args: ["restored_at", null] });
    expect(calls).toContainEqual({
      method: "order",
      args: ["deleted_at", { ascending: false }],
    });
  });

  it("listDeletionLog filters by entity type and can include restored rows", async () => {
    state.resolveQueue = [[], []];
    await listDeletionLog("b1", { entityType: "customer", restored: "include" });
    const calls = state.chains[0]!;
    expect(calls).toContainEqual({ method: "eq", args: ["entity_type", "customer"] });
    expect(calls.some((c) => c.method === "is")).toBe(false);
  });

  it("listDeletionLog resolves actor names in one profiles lookup and never ships the snapshot", async () => {
    state.resolveQueue = [
      [logRow, { ...logRow, id: "log-2", entity_type: "customer", restored_by: "u2", restored_at: "2026-10-21T09:00:00+00:00" }],
      [
        { id: "u1", full_name: "Asha Verma", email: "asha@example.com" },
        { id: "u2", full_name: null, email: "editor@example.com" },
      ],
    ];
    const entries = await listDeletionLog("b1");

    expect(state.chains).toHaveLength(2);
    expect(state.chains[1]).toContainEqual({ method: "from", args: ["profiles"] });
    expect(state.chains[1]).toContainEqual({ method: "in", args: ["id", ["u1", "u2"]] });

    expect(entries[0]?.deleted_by_name).toBe("Asha Verma");
    expect(entries[0]?.restored_by_name).toBeNull();
    // full_name missing → the email fallback, same as the ledger badge.
    expect(entries[1]?.restored_by_name).toBe("editor@example.com");
    // The full rows stay in the database.
    expect(entries[0]).not.toHaveProperty("snapshot");
  });

  it("listDeletionLog skips the profiles lookup entirely when no actor ids exist", async () => {
    state.resolveQueue = [[{ ...logRow, deleted_by: null }]];
    const entries = await listDeletionLog("b1");
    expect(state.chains).toHaveLength(1);
    expect(entries[0]?.deleted_by_name).toBeNull();
  });

  it("listDeletionLog caps the read when a limit is given (S-56's 200-row page)", async () => {
    state.resolveQueue = [[], []];
    await listDeletionLog("b1", { limit: 200 });
    expect(state.chains[0]).toContainEqual({ method: "limit", args: [200] });
  });
it("purgeDeletionLog calls purge_deletion_log RPC with dry_run and scope", async () => {
    state.rpcValue = [{ entries_removed: 5, customers_removed: 2, transactions_removed: 3, revisions_removed: 1, unrestored: 0 }];
    const res = await purgeDeletionLog({
      businessId: "b1",
      before: "2026-09-01T00:00:00.000Z",
      scope: "restored",
      dryRun: true,
    });
    expect(state.rpcCalls).toContainEqual({
      fn: "purge_deletion_log",
      args: {
        p_business_id: "b1",
        p_before: "2026-09-01T00:00:00.000Z",
        p_scope: "restored",
        p_dry_run: true,
      },
    });
    expect(res.entries_removed).toBe(5);
  });

  const exportColumns =
    "id, entity_type, label, summary, reason, deleted_at, deleted_by, restored_at, restored_by";

  it("exportDeletionLog reads the deletion_log table, not the capped RPC", async () => {
    state.tables = { deletion_log: [logRow], profiles: [] };
    await exportDeletionLog("b1");
    const calls = state.chains[0]!;
    expect(calls).toContainEqual({ method: "from", args: ["deletion_log"] });
    expect(calls).toContainEqual({ method: "select", args: [exportColumns, { count: "exact" }] });
    expect(calls).toContainEqual({ method: "eq", args: ["business_id", "b1"] });
    expect(calls.filter((c) => c.method === "order").map((c) => c.args)).toEqual([
      ["deleted_at", { ascending: false }],
      ["id", { ascending: true }],
    ]);
    expect(calls.some((c) => c.method === "is" || c.method === "limit")).toBe(false);
    expect(exportColumns).not.toContain("snapshot");
    expect(state.rpcCalls).toEqual([]);
  });

  it("exportDeletionLog returns every row when the server's limit is below the list", async () => {
    state.serverLimit = 2;
    state.tables = {
      deletion_log: [1, 2, 3, 4, 5].map((n) => ({ ...logRow, id: `log-${n}` })),
      profiles: [{ id: "u1", full_name: "Asha Verma", email: null }],
    };
    const rows = await exportDeletionLog("b1");
    expect(rows.map((r) => r.id)).toEqual(["log-1", "log-2", "log-3", "log-4", "log-5"]);
  });

  it("exportDeletionLog takes the amount from the amount or the balance, as a number or null", async () => {
    state.tables = {
      deletion_log: [
        { ...logRow, id: "a", summary: { amount: "500.50", balance: 1 } },
        { ...logRow, id: "b", entity_type: "customer", summary: { amount: 1, balance: -20 } },
        { ...logRow, id: "c", entity_type: "customer", summary: { balance: 0 } },
        { ...logRow, id: "d", summary: {} },
        { ...logRow, id: "e", entity_type: "customer", summary: { balance: null } },
      ],
      profiles: [],
    };
    const rows = await exportDeletionLog("b1");
    expect(rows.map((r) => r.amount)).toEqual([500.5, -20, 0, null, null]);
    expect(rows[0]).not.toHaveProperty("summary");
  });

  it("exportDeletionLog names the deleter and restorer, leaving a never-restored row empty", async () => {
    const restored = { restored_at: "2026-10-21T09:00:00+00:00" };
    state.tables = {
      deletion_log: [
        { ...logRow, id: "a", deleted_by: "u1", restored_by: "u2", ...restored },
        { ...logRow, id: "b", deleted_by: "u2", restored_by: "gone", ...restored },
        { ...logRow, id: "c", deleted_by: null, restored_by: null, ...restored },
        { ...logRow, id: "d", deleted_by: "gone" },
      ],
      profiles: [
        { id: "u1", full_name: "Asha Verma", email: "asha@example.com" },
        { id: "u2", full_name: null, email: "editor@example.com" },
      ],
    };
    const rows = await exportDeletionLog("b1");
    expect(rows.map((r) => [r.deleter_name, r.restorer_name])).toEqual([
      ["Asha Verma", "editor@example.com"],
      ["editor@example.com", "Former member"],
      ["Former member", "Former member"],
      ["Former member", null],
    ]);
  });

  it("exportDeletionLog looks names up in batches and reads every page of each", async () => {
    state.serverLimit = 60;
    const people = Array.from({ length: 150 }, (_, i) => `u${i}`);
    state.tables = {
      deletion_log: people.map((id) => ({ ...logRow, id: `log-${id}`, deleted_by: id })),
      profiles: people.map((id) => ({ id, full_name: `Name ${id}`, email: null })),
    };
    const rows = await exportDeletionLog("b1");
    expect(rows.map((r) => r.deleter_name)).toEqual(people.map((id) => `Name ${id}`));
    const lookups = state.chains.filter((calls) => calls[0]!.args[0] === "profiles");
    const sizes = lookups.map((calls) => (calls.find((c) => c.method === "in")!.args[1] as unknown[]).length);
    expect(Math.max(...sizes)).toBe(100);
    expect(lookups[0]).toContainEqual({ method: "select", args: ["id, full_name, email", { count: "exact" }] });
    expect(lookups[0]).toContainEqual({ method: "order", args: ["id", { ascending: true }] });
  });
});
