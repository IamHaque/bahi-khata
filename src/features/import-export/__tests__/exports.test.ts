import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  downloadBusinessBackup,
  exportCustomersCsv,
  exportTransactionsCsv,
} from "@/features/import-export/exports";
import { downloadCsv } from "@/features/import-export/csv";
import { queryCustomers } from "@/features/customers/api";
import { queryTransactions } from "@/features/transactions/api";
import type { CustomerListRow } from "@/features/customers/api";
import type { TransactionListRow } from "@/features/transactions/api";

// S-39 — every export downloads EXACTLY what the current filters match,
// never just the visible page: the reads page through the server in
// bounded chunks and report progress per page. The cell escaping is
// csv.test.ts's contract; here the exports are checked for paging,
// progress, filters and file naming.

vi.mock("@/features/customers/api", () => ({ queryCustomers: vi.fn() }));
vi.mock("@/features/transactions/api", () => ({ queryTransactions: vi.fn() }));
vi.mock("@/features/import-export/csv", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/import-export/csv")>();
  return { ...actual, downloadCsv: vi.fn() };
});

const PAGE = 500;

function customerRow(name: string): CustomerListRow {
  return {
    id: `c-${name}`,
    name,
    phone: null,
    balance: 100,
    last_activity: null,
    created_at: "2024-01-01T00:00:00.000Z",
  } as unknown as CustomerListRow;
}

function transactionRow(id: string, customerName: string): TransactionListRow {
  return {
    id,
    customer: { id: "c1", name: customerName, phone: null },
    type: "charge",
    amount: 100,
    occurred_at: "2024-01-15T00:00:00.000Z",
    note: null,
    status: "posted",
  } as unknown as TransactionListRow;
}

beforeEach(() => {
  vi.mocked(downloadCsv).mockClear();
});

describe("exportCustomersCsv (S-39)", () => {
  it("exports numeric credit balances and protected customer text", async () => {
    vi.mocked(queryCustomers).mockResolvedValueOnce({ items: [{ ...customerRow("=1+1"), balance: -500 }], total: 1, allTotal: 1 });
    await exportCustomersCsv("b1", {}, () => {});
    expect(vi.mocked(downloadCsv).mock.calls[0]![1]).toMatchInlineSnapshot(`
      "name,phone,balance,last_activity,created
      '=1+1,,-500,,2024-01-01T00:00:00.000Z"
    `);
  });
  it("pages through the server until every matching row is fetched", async () => {
    vi.mocked(queryCustomers)
      .mockResolvedValueOnce({
        items: [customerRow("A"), customerRow("B")],
        total: 5,
        allTotal: 5,
      })
      .mockResolvedValueOnce({
        items: [customerRow("C"), customerRow("D")],
        total: 5,
        allTotal: 5,
      })
      .mockResolvedValueOnce({
        items: [customerRow("E")],
        total: 5,
        allTotal: 5,
      });

    const progress: Array<[number, number]> = [];
    await exportCustomersCsv(
      "b1",
      { search: "a", status: "all", sort: "name", dir: "asc" },
      (done, total) => progress.push([done, total]),
    );

    // Same filters every page — only the page number moves.
    const pages = vi.mocked(queryCustomers).mock.calls.map(([, params]) => params);
    expect(pages).toEqual([
      { search: "a", status: "all", sort: "name", dir: "asc", page: 1, pageSize: PAGE },
      { search: "a", status: "all", sort: "name", dir: "asc", page: 2, pageSize: PAGE },
      { search: "a", status: "all", sort: "name", dir: "asc", page: 3, pageSize: PAGE },
    ]);
    // Progress is reported per page.
    expect(progress).toEqual([
      [2, 5],
      [4, 5],
      [5, 5],
    ]);

    expect(vi.mocked(downloadCsv)).toHaveBeenCalledTimes(1);
    const [filename, csv] = vi.mocked(downloadCsv).mock.calls[0]!;
    expect(filename).toBe("customers.csv");
    // Header + all five customers, in fetch order.
    expect(csv.split("\n")).toHaveLength(6);
    expect(csv).toContain("A");
    expect(csv).toContain("E");
  });

  it("stops at an empty page even when a stale total claims more", async () => {
    vi.mocked(queryCustomers)
      .mockResolvedValueOnce({
        items: [customerRow("A")],
        total: 10,
        allTotal: 10,
      })
      .mockResolvedValueOnce({ items: [], total: 10, allTotal: 10 });

    await exportCustomersCsv("b1", {}, () => {});

    expect(queryCustomers).toHaveBeenCalledTimes(2);
    const [, csv] = vi.mocked(downloadCsv).mock.calls[0]!;
    expect(csv.split("\n")).toHaveLength(2);
  });

  it("downloads a header-only file when nothing matches", async () => {
    vi.mocked(queryCustomers).mockResolvedValueOnce({
      items: [],
      total: 0,
      allTotal: 0,
    });

    await exportCustomersCsv("b1", { search: "ghost" }, () => {});

    const [filename, csv] = vi.mocked(downloadCsv).mock.calls[0]!;
    expect(filename).toBe("customers.csv");
    expect(csv).toBe("name,phone,balance,last_activity,created");
  });

  it("pipes every cell through the safe-cell rule", async () => {
    vi.mocked(queryCustomers).mockResolvedValueOnce({
      items: [customerRow("=SUM(A1)")],
      total: 1,
      allTotal: 1,
    });

    await exportCustomersCsv("b1", {}, () => {});

    const [, csv] = vi.mocked(downloadCsv).mock.calls[0]!;
    expect(csv).toContain("'=SUM(A1)");
  });
});

describe("exportTransactionsCsv (S-39)", () => {
  it("exports numeric amounts and preserves formula protection for notes", async () => {
    vi.mocked(queryTransactions).mockResolvedValueOnce({ rows: [{ ...transactionRow("t1", "Asha"), amount: -500, note: "-5" }], total: 1 });
    await exportTransactionsCsv("b1", { type: "all", includeVoided: false }, () => {});
    expect(vi.mocked(downloadCsv).mock.calls[0]![1]).toMatchInlineSnapshot(`
      "date,type,customer,amount,note,status
      2024-01-15T00:00:00.000Z,charge,Asha,-500,'-5,posted"
    `);
  });
  it("exports the filtered entries with their customer names", async () => {
    vi.mocked(queryTransactions)
      .mockResolvedValueOnce({
        rows: [transactionRow("t1", "Asha Verma"), transactionRow("t2", "Rahim")],
        total: 3,
      })
      .mockResolvedValueOnce({
        rows: [transactionRow("t3", "Asha Verma")],
        total: 3,
      });

    const filters = {
      range: { kind: "all" } as never,
      type: "all" as const,
      customerId: null,
      search: "",
      includeVoided: true,
      sort: "occurred_at" as const,
      dir: "desc" as const,
    };
    await exportTransactionsCsv("b1", filters, () => {});

    const pages = vi.mocked(queryTransactions).mock.calls.map(([, params]) => params);
    expect(pages[0]).toMatchObject({ page: 1, pageSize: PAGE, includeVoided: true });
    expect(pages[1]).toMatchObject({ page: 2, pageSize: PAGE });

    const [filename, csv] = vi.mocked(downloadCsv).mock.calls[0]!;
    expect(filename).toBe("transactions.csv");
    expect(csv.split("\n")[0]).toBe("date,type,customer,amount,note,status");
    expect(csv.split("\n")).toHaveLength(4);
    expect(csv).toContain("Asha Verma");
  });
});

describe("downloadBusinessBackup (S-39)", () => {
  type Entry = TransactionListRow;

  /** Serves both customer lists and the entries, one page per call. */
  function serve(active: CustomerListRow[], archived: CustomerListRow[], entries: Entry[]) {
    vi.mocked(queryCustomers).mockImplementation(async (_id, params) => {
      const all = params?.status === "archived" ? archived : active;
      return { items: all, total: all.length, allTotal: active.length };
    });
    vi.mocked(queryTransactions).mockResolvedValue({ rows: entries, total: entries.length });
  }

  const entry = (id: string) => transactionRow(id, "Asha");
  const entries = (from: number, count: number) =>
    Array.from({ length: count }, (_, i) => entry(`t${from + i}`));
  const lines = (call: number) => vi.mocked(downloadCsv).mock.calls[call]![1].split("\n");

  beforeEach(() => {
    vi.mocked(queryCustomers).mockReset();
    vi.mocked(queryTransactions).mockReset();
  });

  it("holds archived customers and voided entries, customers.csv first", async () => {
    serve(
      [customerRow("A")],
      [{ ...customerRow("Z"), archived_at: "2024-02-01T00:00:00.000Z" }],
      [entry("t1"), { ...entry("t2"), status: "voided" }, entry("t3"), { ...entry("t4"), status: "voided" }],
    );

    await downloadBusinessBackup("b1", () => {});

    expect(vi.mocked(queryCustomers).mock.calls.map(([, params]) => params)).toEqual([
      { status: "all", page: 1, pageSize: PAGE },
      { status: "archived", page: 1, pageSize: PAGE },
    ]);
    expect(queryTransactions).toHaveBeenCalledWith("b1", {
      includeVoided: true,
      includeArchived: true,
      page: 1,
      pageSize: PAGE,
    });
    expect(vi.mocked(downloadCsv).mock.calls.map((call) => call[0])).toEqual([
      "customers.csv",
      "transactions.csv",
    ]);
    expect(lines(0)).toHaveLength(3);
    expect(lines(1)).toHaveLength(5);
  });

  it("appends the extra columns and protects formula-like text", async () => {
    serve(
      [
        {
          ...customerRow("=1+1"),
          email: "a@example.test",
          address: "12 Road",
          alternate_contact_name: "Bina",
          alternate_contact_phone: "017",
          notes: "=note",
          tags: ["a", "b"],
          archived_at: null,
        },
      ],
      [],
      [
        {
          ...entry("t1"),
          customer_id: "c1",
          customer: { id: "c1", name: "=name", phone: "018" },
          status: "voided",
          void_reason: "=why",
        },
      ],
    );

    await downloadBusinessBackup("b1", () => {});

    expect(lines(0)).toEqual([
      "name,phone,balance,last_activity,created,id,email,address,alternate_contact_name,alternate_contact_phone,notes,tags,archived_at",
      `'=1+1,,100,,2024-01-01T00:00:00.000Z,c-=1+1,a@example.test,12 Road,Bina,017,'=note,"a, b",`,
    ]);
    expect(lines(1)).toEqual([
      "date,type,customer,amount,note,status,id,customer_id,customer_phone,void_reason",
      "2024-01-15T00:00:00.000Z,charge,'=name,100,,voided,t1,c1,018,'=why",
    ]);
  });

  it("writes plain + phone numbers as typed in all three phone columns (R23)", async () => {
    const phone = "+880 1711-000000";
    serve(
      [{ ...customerRow("A"), phone, alternate_contact_phone: phone }],
      [],
      [{ ...entry("t1"), customer: { id: "c1", name: "A", phone }, note: "+880" }],
    );

    await downloadBusinessBackup("b1", () => {});

    expect(lines(0)[1]!.split(",").filter((cell) => cell === phone)).toHaveLength(2);
    expect(lines(1)[1]!.split(",")).toEqual(expect.arrayContaining([phone, "'+880"]));
  });

  it("asks for the server's own page size when it gives fewer rows", async () => {
    serve([], [], []);
    vi.mocked(queryTransactions)
      .mockResolvedValueOnce({ rows: entries(0, 100), total: 250 })
      .mockResolvedValueOnce({ rows: entries(100, 100), total: 250 })
      .mockResolvedValueOnce({ rows: entries(200, 50), total: 250 });
    const progress: Array<[number, number]> = [];

    await downloadBusinessBackup("b1", (done, total) => progress.push([done, total]));

    expect(
      vi.mocked(queryTransactions).mock.calls.map(([, p]) => [p.page, p.pageSize]),
    ).toEqual([[1, PAGE], [2, 100], [3, 100]]);
    expect(progress.slice(-3)).toEqual([[100, 250], [200, 250], [250, 250]]);
    expect(lines(1)).toHaveLength(251);
  });

  it.each([
    ["an empty page arrives early", { rows: [], total: 2 }],
    ["the total changes", { rows: [entry("t2")], total: 3 }],
    ["the same id arrives twice", { rows: [entry("t1")], total: 2 }],
  ])("downloads nothing when %s", async (_case, second) => {
    serve([customerRow("A")], [], []);
    vi.mocked(queryTransactions)
      .mockResolvedValueOnce({ rows: [entry("t1")], total: 2 })
      .mockResolvedValueOnce(second);

    await expect(downloadBusinessBackup("b1", () => {})).rejects.toThrow();
    expect(downloadCsv).not.toHaveBeenCalled();
  });

  it("downloads nothing when a customer is in both lists", async () => {
    serve([customerRow("A")], [customerRow("A")], []);

    await expect(downloadBusinessBackup("b1", () => {})).rejects.toThrow();
    expect(downloadCsv).not.toHaveBeenCalled();
  });

  it("downloads nothing when a customer is restored between the two customer reads", async () => {
    const active = [customerRow("A")];
    serve(active, [], []);
    vi.mocked(queryCustomers).mockImplementation(async (_id, params) =>
      params?.status === "archived"
        ? { items: [], total: 0, allTotal: active.length + 1 }
        : { items: active, total: active.length, allTotal: active.length },
    );

    await expect(downloadBusinessBackup("b1", () => {})).rejects.toThrow();
    expect(downloadCsv).not.toHaveBeenCalled();
  });

  it("downloads nothing when rows arrive without a count", async () => {
    serve([], [], []);
    vi.mocked(queryTransactions).mockResolvedValue({ rows: [entry("t1")], total: 0 });

    await expect(downloadBusinessBackup("b1", () => {})).rejects.toThrow();
    expect(downloadCsv).not.toHaveBeenCalled();
  });

  it("downloads nothing when the entries fail after the customers were read", async () => {
    serve([customerRow("A")], [], []);
    vi.mocked(queryTransactions).mockRejectedValue(new Error("offline"));

    await expect(downloadBusinessBackup("b1", () => {})).rejects.toThrow("offline");
    expect(queryCustomers).toHaveBeenCalledTimes(2);
    expect(downloadCsv).not.toHaveBeenCalled();
  });
});
