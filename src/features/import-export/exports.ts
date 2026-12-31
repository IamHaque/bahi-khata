import {
  queryCustomers,
  type CustomerListParams,
  type CustomerListRow,
} from "@/features/customers/api";
import {
  queryTransactions,
  type TransactionListParams,
  type TransactionListRow,
} from "@/features/transactions/api";
import { AppError } from "@/lib/AppError";
import { readAllPages } from "@/lib/readAllPages";
import { csvNumber, csvPhone, downloadCsv, toCsv } from "./csv";

// S-39 — every export downloads EXACTLY what the current filters match,
// never just the visible page: the reads page through the server in
// bounded chunks (500 rows per request) and report progress per page,
// so a business with years of history exports without the browser ever
// holding a single unbounded response.

const PAGE_SIZE = 500;

export type ExportProgress = (done: number, total: number) => void;

/** The list page's filters, minus paging — the export re-runs them all. */
export type CustomerExportFilters = Pick<
  CustomerListParams,
  "search" | "status" | "sort" | "dir"
>;

export type TransactionExportFilters = Omit<
  TransactionListParams,
  "page" | "pageSize"
>;

const CUSTOMER_HEADERS = ["name", "phone", "balance", "last_activity", "created"];

function customerCells(row: CustomerListRow) {
  return [
    row.name,
    csvPhone(row.phone ?? ""),
    csvNumber(row.balance),
    row.last_activity ?? "",
    row.created_at,
  ];
}

const TRANSACTION_HEADERS = ["date", "type", "customer", "amount", "note", "status"];

function transactionCells(row: TransactionListRow) {
  return [
    row.occurred_at,
    row.type,
    row.customer.name,
    csvNumber(row.amount),
    row.note ?? "",
    row.status,
  ];
}

export async function exportCustomersCsv(
  businessId: string,
  filters: CustomerExportFilters,
  onProgress: ExportProgress,
): Promise<void> {
  const items: CustomerListRow[] = [];
  let page = 1;
  let total = Number.POSITIVE_INFINITY;

  while (items.length < total) {
    const result = await queryCustomers(businessId, {
      ...filters,
      page,
      pageSize: PAGE_SIZE,
    });
    total = result.total;
    items.push(...result.items);
    onProgress(items.length, total);
    // An empty page means the server has nothing more to give.
    if (result.items.length === 0) break;
    page += 1;
  }

  const csv = toCsv(CUSTOMER_HEADERS, items.map(customerCells));
  downloadCsv("customers.csv", csv);
}

export async function exportTransactionsCsv(
  businessId: string,
  filters: TransactionExportFilters,
  onProgress: ExportProgress,
): Promise<void> {
  const rows: TransactionListRow[] = [];
  let page = 1;
  let total = Number.POSITIVE_INFINITY;

  while (rows.length < total) {
    const result = await queryTransactions(businessId, {
      ...filters,
      page,
      pageSize: PAGE_SIZE,
    });
    total = result.total;
    rows.push(...result.rows);
    onProgress(rows.length, total);
    if (result.rows.length === 0) break;
    page += 1;
  }

  const csv = toCsv(TRANSACTION_HEADERS, rows.map(transactionCells));
  downloadCsv("transactions.csv", csv);
}

const incompleteBackup = () =>
  new AppError("unknown", "The backup could not read every row. Please try again.");

function assertUniqueIds(rows: Array<{ id: string }>): void {
  if (new Set(rows.map((row) => row.id)).size !== rows.length) throw incompleteBackup();
}

/** Every row or an error: a short backup must never look complete. */
async function readWholeList<T extends { id: string }>(
  readPage: (page: number, pageSize: number) => Promise<{ rows: T[]; total: number }>,
  onProgress: ExportProgress,
): Promise<T[]> {
  let size = PAGE_SIZE;
  let total = 0;
  const rows = await readAllPages<T>(async (from) => {
    // The server may give fewer rows than asked; its page size then sets ours.
    if (from > 0 && from < size) size = from;
    if (from % size !== 0) throw incompleteBackup();
    const page = await readPage(from / size + 1, size);
    onProgress(from + page.rows.length, page.total);
    total = page.total;
    return { data: page.rows, error: null, count: page.total };
  }, undefined, 0); // pages here are numbered, so they cannot overlap
  // A missing count arrives as 0 and would end the read after one page.
  if (rows.length !== total) throw incompleteBackup();
  assertUniqueIds(rows);
  return rows;
}

/**
 * The Settings backup and the delete dialog's pre-delete copy:
 * customers.csv then transactions.csv for the WHOLE business, archived
 * customers and voided entries included. Nothing downloads until every
 * read has succeeded.
 */
export async function downloadBusinessBackup(
  businessId: string,
  onProgress: ExportProgress,
): Promise<void> {
  let activeCount = 0;
  const readCustomers = (status: "all" | "archived") =>
    readWholeList(async (page, pageSize) => {
      const result = await queryCustomers(businessId, { status, page, pageSize });
      activeCount = result.allTotal;
      return { rows: result.items, total: result.total };
    }, onProgress);

  const active = await readCustomers("all");
  const archived = await readCustomers("archived");
  // A customer restored between the two reads would be in neither.
  if (activeCount !== active.length) throw incompleteBackup();
  const customers = [...active, ...archived];
  // A customer archived between the two reads would be in both.
  assertUniqueIds(customers);
  const entries = await readWholeList(
    (page, pageSize) =>
      queryTransactions(businessId, {
        includeVoided: true,
        includeArchived: true,
        page,
        pageSize,
      }),
    onProgress,
  );

  const customersCsv = toCsv(
    [
      ...CUSTOMER_HEADERS,
      "id",
      "email",
      "address",
      "alternate_contact_name",
      "alternate_contact_phone",
      "notes",
      "tags",
      "archived_at",
    ],
    customers.map((row) => [
      ...customerCells(row),
      row.id,
      row.email ?? "",
      row.address ?? "",
      row.alternate_contact_name ?? "",
      csvPhone(row.alternate_contact_phone ?? ""),
      row.notes ?? "",
      (row.tags ?? []).join(", "),
      row.archived_at ?? "",
    ]),
  );
  const transactionsCsv = toCsv(
    [...TRANSACTION_HEADERS, "id", "customer_id", "customer_phone", "void_reason"],
    entries.map((row) => [
      ...transactionCells(row),
      row.id,
      row.customer_id,
      csvPhone(row.customer.phone ?? ""),
      row.void_reason ?? "",
    ]),
  );
  downloadCsv("customers.csv", customersCsv);
  downloadCsv("transactions.csv", transactionsCsv);
}
