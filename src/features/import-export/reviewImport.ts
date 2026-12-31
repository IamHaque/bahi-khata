import { groupByCustomer, type CsvRow, type ValidationError } from "@/lib/csv-import";
import type { ImportCustomer, ImportUpdate } from "./api";
import { matchImport, type MatchResult, type RecordedEntry } from "./matchImport";

export type Choice = "add" | "update" | "skip";
/** Keyed by the row's line in the file. */
export type Choices = ReadonlyMap<number, Choice>;

export interface FileRange {
  /** The dates of the earliest and latest rows. */
  first: string;
  last: string;
  /** Local midnight of the first day, and of the day after the last. */
  start: string;
  end: string;
}
export interface DuplicateWarning {
  name: string;
  existing: ImportCustomer;
  same: "name" | "phone";
}
export interface CustomerPreview {
  name: string;
  phone: string;
  transactions: number;
  /** Current balance (existing) plus the charges-minus-payments to be added. */
  resultingBalance: number;
  existing: boolean;
}
export interface ImportReview {
  rowsRead: number;
  range: FileRange | null;
  invalidRows: ValidationError[];
  match: MatchResult;
  duplicates: DuplicateWarning[];
  customersByKey: ReadonlyMap<string, ImportCustomer>;
}
export interface ImportSelection {
  rows: CsvRow[]; // exactly what will be added, in file order
  updates: ImportUpdate[]; // recorded entries to change
  newCustomers: Array<{ name: string; phone: string }>;
  customers: CustomerPreview[];
  undecided: number;
  skipped: number;
}

/** The same key the parser groups on and the RPC matches with. */
export function matchKey(name: string, phone: string): string {
  return phone ? `${name.toLowerCase()}|${phone}` : name.toLowerCase();
}

function localMidnight(when: string, daysLater: number): string {
  const date = new Date(when);
  date.setDate(date.getDate() + daysLater);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

export function fileRange(rows: CsvRow[]): FileRange | null {
  if (rows.length === 0) return null;
  // The parser writes every date with toISOString, so text order is time order.
  let first = rows[0]!.date;
  let last = first;
  for (const { date } of rows) {
    if (date < first) first = date;
    if (date > last) last = date;
  }
  return { first, last, start: localMidnight(first, 0), end: localMidnight(last, 1) };
}

/** Existing customers a new one could be a second copy of: same name, or same phone digits. */
function findDuplicates(newRows: CsvRow[], customers: ImportCustomer[]): DuplicateWarning[] {
  const digits = (phone: string | null) => (phone ?? "").replace(/\D/g, "");
  const byName = new Map<string, ImportCustomer>();
  const byPhone = new Map<string, ImportCustomer>();
  for (const customer of customers) {
    const name = customer.name.toLowerCase();
    const phone = digits(customer.phone);
    if (!byName.has(name)) byName.set(name, customer);
    if (phone && !byPhone.has(phone)) byPhone.set(phone, customer);
  }

  return groupByCustomer(newRows).flatMap(({ customerName: name, customerPhone }) => {
    const warnings: DuplicateWarning[] = [];
    const sameName = byName.get(name.toLowerCase());
    const samePhone = byPhone.get(digits(customerPhone));
    if (sameName) warnings.push({ name, existing: sameName, same: "name" });
    if (samePhone && samePhone !== sameName) {
      warnings.push({ name, existing: samePhone, same: "phone" });
    }
    return warnings;
  });
}

export function buildReview(
  parsed: { validRows: CsvRow[]; invalidRows: ValidationError[] },
  customers: ImportCustomer[], // oldest first, as getImportCustomers returns them
  entries: RecordedEntry[],
): ImportReview {
  // The oldest customer per key, archived or not: the one import_history picks.
  const customersByKey = new Map<string, ImportCustomer>();
  for (const customer of customers) {
    const key = matchKey(customer.name, customer.phone ?? "");
    if (!customersByKey.has(key)) customersByKey.set(key, customer);
  }

  const invalidRows = [...parsed.invalidRows];
  const toMatch: Array<{ row: CsvRow; customerId: string | null }> = [];
  const newRows: CsvRow[] = [];
  for (const row of parsed.validRows) {
    const match = customersByKey.get(matchKey(row.customer_name, row.customer_phone));
    if (match?.archived_at) {
      invalidRows.push({
        rowNumber: row.rowNumber,
        field: "customer_name",
        message: "Customer is archived. Restore them first.",
      });
      continue;
    }
    if (!match) newRows.push(row);
    toMatch.push({ row, customerId: match?.id ?? null });
  }

  return {
    // Row 0 is a problem with the file itself, not a row that was read.
    rowsRead:
      parsed.validRows.length + parsed.invalidRows.filter((e) => e.rowNumber > 0).length,
    range: fileRange(parsed.validRows),
    invalidRows,
    match: matchImport(toMatch, entries),
    duplicates: findDuplicates(newRows, customers),
    customersByKey,
  };
}

export function selectRows(
  review: ImportReview,
  choices: Choices,
  balances: Record<string, number>,
): ImportSelection {
  const rows = [...review.match.fresh];
  const updates: ImportUpdate[] = [];
  const updated = new Map<CsvRow, number>(); // row -> what the update moves, in paise
  const paise = (amount: number) => Math.round(amount * 100);
  const signed = (type: CsvRow["type"], amount: number) =>
    type === "charge" ? paise(amount) : -paise(amount);
  let undecided = 0;
  let skipped = 0;
  for (const { row, unclear, candidates } of review.match.changed) {
    const choice = choices.get(row.rowNumber);
    if (choice === "update" && !unclear) {
      const { entry, changedField } = candidates[0]!;
      const { type, amount, occurred_at, note } = entry;
      const old = { type, amount, occurred_at, note };
      const next = {
        ...old,
        ...{
          type: { type: row.type },
          day: { occurred_at: row.date },
          amount: { amount: row.amount },
          note: { note: row.note },
        }[changedField],
      };
      updates.push({ id: entry.id, old, new: next });
      updated.set(row, signed(next.type, next.amount) - signed(old.type, old.amount));
    } else if (choice === "add") rows.push(row);
    else if (choice === "skip") skipped++;
    else undecided++;
  }
  rows.sort((a, b) => a.rowNumber - b.rowNumber);

  const shown = [...rows, ...updated.keys()].sort((a, b) => a.rowNumber - b.rowNumber);
  const customers: CustomerPreview[] = groupByCustomer(shown).map((group) => {
    const match = review.customersByKey.get(
      matchKey(group.customerName, group.customerPhone),
    );
    const total = group.transactions.reduce(
      (sum, row) => sum + (updated.get(row) ?? signed(row.type, row.amount)),
      paise(match ? (balances[match.id] ?? 0) : 0),
    );
    return {
      name: group.customerName,
      phone: group.customerPhone,
      transactions: group.transactions.filter((row) => !updated.has(row)).length,
      resultingBalance: total / 100,
      existing: Boolean(match),
    };
  });

  return {
    rows,
    updates,
    newCustomers: customers
      .filter((c) => !c.existing)
      .map(({ name, phone }) => ({ name, phone })),
    customers,
    undecided,
    skipped,
  };
}
