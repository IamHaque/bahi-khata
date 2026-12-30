import type { CsvRow } from "@/lib/csv-import";
import { localDay } from "@/lib/localDay";
import type { TransactionSource, TransactionStatus, TransactionType } from "@/types";

export interface RecordedEntry {
  id: string;
  customer_id: string;
  type: TransactionType;
  amount: number;
  occurred_at: string;
  note: string | null;
  status: TransactionStatus;
  source: TransactionSource;
}
/** customerId is null for a customer the import would create. */
export interface MatchInput {
  row: CsvRow;
  customerId: string | null;
}
export type EntryField = "type" | "day" | "amount" | "note";
export interface Candidate {
  entry: RecordedEntry;
  changedField: EntryField;
}
export interface ChangedRow {
  row: CsvRow;
  unclear: boolean;
  candidateCount: number;
  candidates: Candidate[]; // at most three
}
export interface MatchResult {
  recorded: Array<{ row: CsvRow; entry: RecordedEntry }>;
  changed: ChangedRow[];
  fresh: CsvRow[];
  /** Imported entries that neither matched a row nor are listed as a row's candidate. */
  missing: RecordedEntry[];
}

const FIELDS: EntryField[] = ["type", "day", "amount", "note"];
type Values = Record<EntryField, string>;

const valuesOf = (type: string, when: string, amount: number, note: string | null): Values => ({
  type,
  day: localDay(when),
  amount: String(Math.round(Number(amount) * 100)), // whole paise
  note: (note ?? "").trim(),
});

/** Key on every field, or on all but one. */
const keyOf = (customerId: string | null, v: Values, omit: EntryField | null) =>
  JSON.stringify([customerId, omit, ...FIELDS.map((f) => (f === omit ? null : v[f]))]);

function bucket<T>(map: Map<string, T>, key: string, create: () => T): T {
  let value = map.get(key);
  if (value === undefined) map.set(key, (value = create()));
  return value;
}

/**
 * Sorts file rows into already recorded, looks changed and new, and lists the imported
 * entries the result shows nowhere else. Lookups only: never pairs every row with every entry.
 */
export function matchImport(rows: MatchInput[], entries: RecordedEntry[]): MatchResult {
  const result: MatchResult = { recorded: [], changed: [], fresh: [], missing: [] };

  const exact = new Map<string, { active: RecordedEntry[]; voided: RecordedEntry[] }>();
  const valuesByEntry = new Map<RecordedEntry, Values>();
  for (const entry of entries) {
    const values = valuesOf(entry.type, entry.occurred_at, entry.amount, entry.note);
    valuesByEntry.set(entry, values);
    const same = bucket(exact, keyOf(entry.customer_id, values, null), () => ({
      active: [],
      voided: [],
    }));
    same[entry.status === "voided" ? "voided" : "active"].push(entry);
  }

  // Identical rows and entries pair one to one. A null customerId equals no entry's key.
  const leftoverRows: Array<{ row: CsvRow; customerId: string | null; values: Values }> = [];
  const used = new Set<RecordedEntry>();
  for (const { row, customerId } of rows) {
    const values = valuesOf(row.type, row.date, row.amount, row.note);
    const same = exact.get(keyOf(customerId, values, null));
    const entry = same?.active.pop() ?? same?.voided.pop();
    if (entry) {
      used.add(entry);
      result.recorded.push({ row, entry });
    } else {
      leftoverRows.push({ row, customerId, values });
    }
  }

  // Index what is left by every "all fields but one" key, from both sides.
  const leftoverEntries = entries.filter((e) => e.status !== "voided" && !used.has(e));
  const nearEntries = new Map<string, RecordedEntry[]>();
  const nearRows = new Map<string, number>();
  for (const entry of leftoverEntries) {
    for (const omit of FIELDS) {
      const key = keyOf(entry.customer_id, valuesByEntry.get(entry)!, omit);
      bucket(nearEntries, key, () => []).push(entry);
    }
  }
  for (const { customerId, values } of leftoverRows) {
    for (const omit of FIELDS) {
      const key = keyOf(customerId, values, omit);
      nearRows.set(key, (nearRows.get(key) ?? 0) + 1);
    }
  }

  const rowsNear = (entry: RecordedEntry) =>
    FIELDS.reduce(
      (sum, omit) =>
        sum + (nearRows.get(keyOf(entry.customer_id, valuesByEntry.get(entry)!, omit)) ?? 0),
      0,
    );

  // No leftover row equals a leftover entry in all four fields, so the buckets never overlap.
  const shown = new Set<RecordedEntry>();
  for (const { row, customerId, values } of leftoverRows) {
    let candidateCount = 0;
    const candidates: Candidate[] = [];
    for (const changedField of FIELDS) {
      const near = nearEntries.get(keyOf(customerId, values, changedField)) ?? [];
      candidateCount += near.length;
      for (let i = 0; i < near.length && candidates.length < 3; i++) {
        candidates.push({ entry: near[i]!, changedField });
        shown.add(near[i]!);
      }
    }
    if (candidateCount === 0) {
      result.fresh.push(row);
      continue;
    }
    const unclear = candidateCount > 1 || rowsNear(candidates[0]!.entry) > 1;
    result.changed.push({ row, unclear, candidateCount, candidates });
  }

  const customers = new Set(rows.map((r) => r.customerId));
  result.missing = leftoverEntries.filter(
    (e) => e.source === "import" && customers.has(e.customer_id) && !shown.has(e),
  );
  return result;
}
