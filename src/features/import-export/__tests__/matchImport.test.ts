import { describe, expect, it } from "vitest";
import type { CsvRow } from "@/lib/csv-import";
import { matchImport, type MatchInput, type RecordedEntry } from "../matchImport";

const at = (day: number, h = 12, m = 0, s = 0) => new Date(2024, 0, day, h, m, s).toISOString();

let nextId = 0;
const entry = (over: Partial<RecordedEntry> = {}): RecordedEntry => ({
  id: `e${++nextId}`,
  customer_id: "c1",
  type: "charge",
  amount: 100,
  occurred_at: at(15),
  note: "Milk",
  status: "active",
  source: "import",
  ...over,
});

const row = (over: Partial<CsvRow> = {}, customerId: string | null = "c1"): MatchInput => ({
  customerId,
  row: {
    customer_name: "Asha",
    customer_phone: "",
    type: "charge",
    amount: 100,
    date: at(15, 0),
    note: "Milk",
    rowNumber: 2,
    ...over,
  },
});

const empty = { recorded: [], changed: [], fresh: [], missing: [] };

describe("matchImport", () => {
  it("counts an unchanged file as recorded", () => {
    const rows = [row(), row({ type: "payment", amount: 40, note: "" })];
    const a = entry();
    const b = entry({ type: "payment", amount: 40, note: null });

    expect(matchImport(rows, [a, b])).toEqual({
      ...empty,
      recorded: [
        { row: rows[0]!.row, entry: a },
        { row: rows[1]!.row, entry: b },
      ],
    });
  });

  it("matches one to one", () => {
    const rows = [row(), row({ rowNumber: 3 })];
    const a = entry();

    expect(matchImport(rows, [a])).toEqual({
      ...empty,
      recorded: [{ row: rows[0]!.row, entry: a }],
      fresh: [rows[1]!.row],
    });
  });

  it.each([
    ["type", { type: "payment" as const }],
    ["day", { date: at(16, 0) }],
    ["amount", { amount: 101 }],
    ["note", { note: "Bread" }],
  ])("reports a changed %s", (field, over) => {
    const input = row(over);
    const a = entry();

    expect(matchImport([input], [a])).toEqual({
      ...empty,
      changed: [
        {
          row: input.row,
          unclear: false,
          candidateCount: 1,
          candidates: [{ entry: a, changedField: field }],
        },
      ],
    });
  });

  it("treats two changed fields as new and missing", () => {
    const input = row({ amount: 101, note: "Bread" });
    const a = entry();

    expect(matchImport([input], [a])).toEqual({ ...empty, fresh: [input.row], missing: [a] });
  });

  it("counts an equal voided entry as recorded", () => {
    const input = row();
    const a = entry({ status: "voided" });

    expect(matchImport([input], [a])).toEqual({
      ...empty,
      recorded: [{ row: input.row, entry: a }],
    });
  });

  it("uses an active entry before a voided one", () => {
    const active = entry();
    const voided = entry({ status: "voided" });

    for (const entries of [[active, voided], [voided, active]]) {
      const result = matchImport([row()], entries);
      expect(result.recorded[0]!.entry).toBe(active);
      expect(result.missing).toEqual([]);
    }
  });

  it("ignores a near voided entry", () => {
    const input = row({ amount: 101 });

    expect(matchImport([input], [entry({ status: "voided" })])).toEqual({
      ...empty,
      fresh: [input.row],
    });
  });

  it("treats an edited entry like an active one", () => {
    expect(matchImport([row({ amount: 101 })], [entry({ status: "edited" })]).changed).toHaveLength(1);
  });

  it("marks a row near two entries unclear", () => {
    const result = matchImport([row()], [entry({ amount: 90 }), entry({ note: "Bread" })]);

    expect(result.changed).toHaveLength(1);
    expect(result.changed[0]).toMatchObject({ unclear: true, candidateCount: 2 });
    expect(result.missing).toEqual([]);
  });

  it("marks two rows near one entry unclear", () => {
    const result = matchImport([row({ amount: 101 }), row({ note: "Bread" })], [entry()]);

    expect(result.changed.map((c) => [c.unclear, c.candidateCount])).toEqual([
      [true, 1],
      [true, 1],
    ]);
    expect(result.missing).toEqual([]);
  });

  it("counts every candidate, lists three and leaves the rest missing", () => {
    const entries = [1, 2, 3, 4, 5].map((n) => entry({ amount: n }));
    const result = matchImport([row()], entries);

    expect(result.changed[0]!.candidateCount).toBe(5);
    expect(result.changed[0]!.candidates.map((c) => c.entry)).toEqual(entries.slice(0, 3));
    expect(result.missing).toEqual(entries.slice(3));
  });

  it("keeps matched rows and entries out of the near counts", () => {
    const rows = [row(), row({ amount: 101, rowNumber: 3 })];
    const near = entry({ amount: 99 });

    expect(matchImport(rows, [entry(), near]).changed).toEqual([
      {
        row: rows[1]!.row,
        unclear: false,
        candidateCount: 1,
        candidates: [{ entry: near, changedField: "amount" }],
      },
    ]);
    expect(matchImport([row()], [entry(), near]).missing).toEqual([near]);
  });

  it("trims notes and treats empty as none", () => {
    const result = matchImport(
      [row({ note: " Milk " }), row({ note: "", amount: 5 })],
      [entry(), entry({ note: null, amount: 5 })],
    );

    expect(result.recorded).toHaveLength(2);
  });

  it("compares amounts in whole paise", () => {
    expect(matchImport([row({ amount: 0.1 + 0.2 })], [entry({ amount: 0.3 })]).recorded).toHaveLength(1);
  });

  it("uses the local calendar day", () => {
    expect(matchImport([row()], [entry({ occurred_at: at(15, 23, 59, 59) })]).recorded).toHaveLength(1);
    expect(matchImport([row()], [entry({ occurred_at: at(16, 0) })]).recorded).toEqual([]);
  });

  it("lists as missing only unshown import entries of customers in the file", () => {
    const first = entry({ amount: 1, note: "a" });
    const manual = entry({ amount: 2, note: "b", source: "manual" });
    const absent = entry({ customer_id: "c2" });
    const last = entry({ amount: 3, note: "c" });
    const voided = entry({ amount: 4, note: "d", status: "voided" });

    const result = matchImport(
      [row({ type: "payment" })],
      [first, manual, absent, last, voided],
    );

    expect(result.missing).toEqual([first, last]);
  });

  it("never matches across customers, or a customer yet to be created", () => {
    const other = row({}, "c2");
    const created = row({}, null);

    expect(matchImport([created, other], [entry()])).toEqual({
      ...empty,
      fresh: [created.row, other.row],
    });
  });

  it.each([
    ["equal", 7, 10_000, 0],
    ["all changed", 5, 0, 10_000],
  ])("handles 10,000 alike rows quickly: %s", (_name, amount, recorded, changed) => {
    const rows = Array.from({ length: 10_000 }, () => row({ amount }));
    const entries = Array.from({ length: 10_000 }, () => entry({ amount: 7 }));

    const start = performance.now();
    const result = matchImport(rows, entries);
    expect(performance.now() - start).toBeLessThan(2_000);

    expect(result.recorded).toHaveLength(recorded);
    expect(result.changed).toHaveLength(changed);
    expect(result.changed.every((c) => c.unclear && c.candidateCount === 10_000)).toBe(true);
    expect(result.fresh).toEqual([]);
    // All-changed rows share one bucket, so every row shows its first three entries.
    expect(result.missing).toEqual(changed ? entries.slice(3) : []);
  });
});
