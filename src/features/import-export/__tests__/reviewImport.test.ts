import { describe, expect, it } from "vitest";
import type { CsvRow } from "@/lib/csv-import";
import type { ImportCustomer } from "../api";
import type { RecordedEntry } from "../matchImport";
import { buildReview, fileRange, matchKey, selectRows, type Choice } from "../reviewImport";

const day = (d: number, h = 0) => new Date(2024, 0, d, h).toISOString();

const row = (rowNumber: number, over: Partial<CsvRow> = {}): CsvRow => ({
  customer_name: "Asha Verma",
  customer_phone: "01711 111111",
  type: "charge",
  amount: 100,
  date: day(5),
  note: "Milk",
  rowNumber,
  ...over,
});

const customer = (id: string, over: Partial<ImportCustomer> = {}): ImportCustomer => ({
  id,
  name: "Asha Verma",
  phone: "01711 111111",
  archived_at: null,
  ...over,
});

const entry = (id: string, over: Partial<RecordedEntry> = {}): RecordedEntry => ({
  id,
  customer_id: "c1",
  type: "charge",
  amount: 100,
  occurred_at: day(5, 12),
  note: "Milk",
  status: "active",
  source: "import",
  ...over,
});

const review = (
  validRows: CsvRow[],
  customers: ImportCustomer[] = [],
  entries: RecordedEntry[] = [],
) => buildReview({ validRows, invalidRows: [] }, customers, entries);

const choose = (...choices: Array<[number, Choice]>) => new Map(choices);

describe("matchKey", () => {
  it("ignores the case of the name and keeps the phone as written", () => {
    expect(matchKey("Asha", "017 1")).toBe("asha|017 1");
    expect(matchKey("Asha", "")).toBe("asha");
  });
});

describe("fileRange", () => {
  it("runs from local midnight of the first day to local midnight after the last", () => {
    const rows = [row(2, { date: day(20) }), row(3, { date: day(5) })];

    expect(fileRange(rows)).toEqual({ first: day(5), last: day(20), start: day(5), end: day(21) });
  });

  it("is null without rows", () => {
    expect(fileRange([])).toBeNull();
  });
});

describe("buildReview", () => {
  it("counts the rows read and keeps the range of every valid row", () => {
    const result = buildReview(
      {
        validRows: [row(2), row(3, { date: day(20) })],
        invalidRows: [
          { rowNumber: 4, field: "amount", message: "Bad amount" },
          { rowNumber: 0, field: "file", message: "Not a row" },
        ],
      },
      [],
      [],
    );

    expect(result.rowsRead).toBe(3);
    expect(result.range).toMatchObject({ first: day(5), last: day(20) });
    expect(result.invalidRows).toHaveLength(2);
  });

  it("refuses a row when the oldest customer of that name and phone is archived", () => {
    const result = review(
      [row(2)],
      [customer("c1", { archived_at: day(1) }), customer("c2")],
    );

    expect(result.invalidRows).toEqual([
      { rowNumber: 2, field: "customer_name", message: "Customer is archived. Restore them first." },
    ]);
    expect(result.match.fresh).toEqual([]);
    expect(result.range).not.toBeNull();
    expect(result.rowsRead).toBe(1);
  });

  it("compares with the oldest customer when a newer one is archived", () => {
    const result = review(
      [row(2)],
      [customer("c1"), customer("c2", { archived_at: day(1) })],
      [entry("e1")],
    );

    expect(result.invalidRows).toEqual([]);
    expect(result.match.recorded).toHaveLength(1);
    expect(result.customersByKey.get(matchKey("Asha Verma", "01711 111111"))?.id).toBe("c1");
  });

  it("warns when a new customer shares a name, whatever the case", () => {
    const asha = customer("c1");
    const result = review([row(2, { customer_name: "asha verma", customer_phone: "999" })], [asha]);

    expect(result.duplicates).toEqual([{ name: "asha verma", existing: asha, same: "name" }]);
  });

  it("warns when a new customer shares a phone, compared by digits", () => {
    const asha = customer("c1", { phone: "01711 111111", archived_at: day(1) });
    const result = review(
      [row(2, { customer_name: "Someone", customer_phone: "01711-111111" })],
      [asha],
    );

    expect(result.duplicates).toEqual([{ name: "Someone", existing: asha, same: "phone" }]);
  });

  it("gives at most one name and one phone warning, the oldest of each", () => {
    const customers = [
      customer("c1", { phone: "1" }),
      customer("c2", { phone: "2" }),
      customer("c3", { name: "Bela", phone: "3-3" }),
      customer("c4", { name: "Chand", phone: "33" }),
    ];
    const result = review([row(2, { customer_phone: "33" })], customers);

    expect(result.duplicates.map((d) => [d.existing.id, d.same])).toEqual([
      ["c1", "name"],
      ["c3", "phone"],
    ]);
  });

  it("never matches two empty phones", () => {
    const result = review(
      [row(2, { customer_name: "Someone", customer_phone: "" })],
      [customer("c1", { phone: null })],
    );

    expect(result.duplicates).toEqual([]);
  });
});

describe("selectRows", () => {
  // Row 3 differs from e1 in the amount only; rows 2 and 4 are new.
  const changedReview = () =>
    review(
      [
        row(2, { date: day(7), amount: 7, note: "Bread" }),
        row(3, { amount: 120 }),
        row(4, { date: day(8), amount: 8, note: "Eggs" }),
      ],
      [customer("c1")],
      [entry("e1")],
    );
  const lines = (rows: CsvRow[]) => rows.map((r) => r.rowNumber);

  it("leaves out a changed row without a choice", () => {
    const selection = selectRows(changedReview(), choose(), {});

    expect(lines(selection.rows)).toEqual([2, 4]);
    expect(selection).toMatchObject({ undecided: 1, skipped: 0 });
  });

  it("sends a changed row marked add, in file order", () => {
    const selection = selectRows(changedReview(), choose([3, "add"]), {});

    expect(lines(selection.rows)).toEqual([2, 3, 4]);
    expect(selection).toMatchObject({ undecided: 0, skipped: 0 });
  });

  it("counts a skipped row and does not send it", () => {
    const selection = selectRows(changedReview(), choose([3, "skip"]), {});

    expect(lines(selection.rows)).toEqual([2, 4]);
    expect(selection).toMatchObject({ undecided: 0, skipped: 1 });
  });

  it("leaves out customers with no row to add", () => {
    const result = review(
      [
        row(2),
        row(3, { customer_name: "Bela", customer_phone: "", amount: 120 }),
        row(4, { customer_name: "Newcomer", customer_phone: "018" }),
      ],
      [customer("c1"), customer("c2", { name: "Bela", phone: null })],
      [entry("e1"), entry("e2", { customer_id: "c2" })],
    );
    const selection = selectRows(result, choose([3, "skip"]), { c1: 500, c2: 500 });

    expect(selection.customers).toEqual([
      { name: "Newcomer", phone: "018", transactions: 1, resultingBalance: 100, existing: false },
    ]);
    expect(selection.newCustomers).toEqual([{ name: "Newcomer", phone: "018" }]);
  });

  it("adds balances in whole paise", () => {
    const result = review([row(2, { amount: 0.2 })], [customer("c1")]);

    expect(selectRows(result, choose(), { c1: 0.1 }).customers).toEqual([
      {
        name: "Asha Verma",
        phone: "01711 111111",
        transactions: 1,
        resultingBalance: 0.3,
        existing: true,
      },
    ]);
  });

  it("takes payments off the balance", () => {
    const result = review([row(2, { type: "payment", amount: 0.1 })], [customer("c1")]);

    expect(selectRows(result, choose(), { c1: 0.3 }).customers[0]?.resultingBalance).toBe(0.2);
  });

  it("has nothing to send for an unchanged file", () => {
    const result = review([row(2)], [customer("c1")], [entry("e1")]);

    expect(selectRows(result, choose(), { c1: 100 })).toEqual({
      rows: [],
      updates: [],
      newCustomers: [],
      customers: [],
      undecided: 0,
      skipped: 0,
    });
  });
});

describe("update choice", () => {
  // e1 differs from the row in the amount only, and was recorded at noon.
  const raised = (type: "charge" | "payment" = "charge") =>
    review(
      [row(2, { type, amount: 150 })],
      [customer("c1")],
      [entry("e1", { type })],
    );

  it("changes only the field that differs and keeps the recorded time", () => {
    const selection = selectRows(raised(), choose([2, "update"]), { c1: 100 });

    expect(selection.rows).toEqual([]);
    expect(selection.updates).toEqual([
      {
        id: "e1",
        old: { type: "charge", amount: 100, occurred_at: day(5, 12), note: "Milk" },
        new: { type: "charge", amount: 150, occurred_at: day(5, 12), note: "Milk" },
      },
    ]);
    expect(selection).toMatchObject({ undecided: 0, skipped: 0, newCustomers: [] });
  });

  it("moves the balance by the difference", () => {
    const balance = (type: "charge" | "payment") =>
      selectRows(raised(type), choose([2, "update"]), { c1: 100 }).customers;

    expect(balance("charge")).toEqual([
      {
        name: "Asha Verma",
        phone: "01711 111111",
        transactions: 0,
        resultingBalance: 150,
        existing: true,
      },
    ]);
    expect(balance("payment")[0]?.resultingBalance).toBe(50);
  });

  it("takes the row's day or note when that is what changed", () => {
    const moved = review([row(2, { date: day(6) })], [customer("c1")], [entry("e1")]);
    expect(selectRows(moved, choose([2, "update"]), {}).updates[0]?.new).toEqual({
      type: "charge",
      amount: 100,
      occurred_at: day(6),
      note: "Milk",
    });

    const renamed = review(
      [row(2, { note: "Curd" })],
      [customer("c1")],
      [entry("e1", { note: null })],
    );
    expect(selectRows(renamed, choose([2, "update"]), {}).updates[0]).toMatchObject({
      old: { note: null },
      new: { note: "Curd", occurred_at: day(5, 12) },
    });
  });

  it("never updates an unclear row", () => {
    // Both rows are close to e1.
    const result = review(
      [row(2, { amount: 120 }), row(3, { amount: 130 })],
      [customer("c1")],
      [entry("e1")],
    );
    const selection = selectRows(result, choose([2, "update"], [3, "update"]), {});

    expect(selection).toMatchObject({ rows: [], updates: [], undecided: 2 });
  });

  it("a 10,000-row file imported again has nothing to add", () => {
    const rows = Array.from({ length: 10_000 }, (_, i) =>
      row(i + 2, { amount: i + 1, note: `n${i}` }),
    );
    const entries = rows.map((r, i) =>
      entry(`e${i}`, { amount: r.amount, note: r.note }),
    );
    const result = review(rows, [customer("c1")], entries);
    const selection = selectRows(result, choose(), {});

    expect(selection.rows).toHaveLength(0);
    expect(result.match.changed).toHaveLength(0);
    expect(selection.undecided).toBe(0);
  });
});
