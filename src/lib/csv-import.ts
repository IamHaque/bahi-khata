import type { TransactionType } from "@/types";
import { MAX_NAME_LENGTH } from "@/features/customers/schemas";
import { amountField, MAX_NOTE_LENGTH } from "@/features/transactions/schemas";

export interface CsvRow {
  customer_name: string;
  customer_phone: string;
  type: TransactionType;
  amount: number;
  date: string;
  note: string;
  rowNumber: number;
}

export interface ValidationError {
  rowNumber: number;
  field: string;
  message: string;
}

export interface CustomerGroup {
  customerName: string;
  customerPhone: string;
  transactions: CsvRow[];
  willCreate: boolean;
}

const REQUIRED_HEADERS = ["customer_name", "type", "amount", "date"];

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i] ?? "";
    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
  }
  result.push(current.trim());
  return result;
}

// Plain digits, or groups in Western (123,456) or Indian (1,23,456) style.
const AMOUNT = /^(?:₹ ?)?(?:\d+|[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d?(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/;

function validateAmount(value: string): number | null {
  const text = value.trim();
  if (!AMOUNT.test(text)) return null;
  const amount = Number(text.replace(/[₹, ]/g, ""));
  return amountField.safeParse(amount).success ? amount : null;
}

function validateDate(value: string): Date | null {
  const text = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const dayFirst = /^(\d{2})([/-])(\d{2})\2(\d{4})$/.exec(text);
  const parts = iso ? [iso[1], iso[2], iso[3]] : dayFirst ? [dayFirst[4], dayFirst[3], dayFirst[1]] : null;
  if (!parts) return null;
  const [year, month, day] = parts.map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  // The constructor rolls 31 February into March; a real date survives.
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date > new Date() ? null : date;
}

function validateType(value: string): TransactionType | null {
  const lower = value.toLowerCase().trim();
  if (lower === "charge") return "charge";
  if (lower === "payment") return "payment";
  return null;
}

export function parseAndValidateCsv(csvContent: string): {
  validRows: CsvRow[];
  invalidRows: ValidationError[];
  headers: string[];
} {
  // Number before dropping blank lines, so errors point at the line in the file.
  const lines = csvContent
    .split(/\r?\n/)
    .map((text, index) => ({ text, rowNumber: index + 1 }))
    .filter(({ text }) => text.trim().length > 0);

  if (lines.length === 0) {
    return {
      validRows: [],
      invalidRows: [{ rowNumber: 0, field: "file", message: "File is empty" }],
      headers: [],
    };
  }

  const headerLine = lines[0]?.text ?? "";
  const headers = parseCsvLine(headerLine).map((h) => h.toLowerCase().trim());

  // A trailing comma adds an empty heading, which would hide a shifted value.
  while (headers[headers.length - 1] === "") headers.pop();

  const missingRequired = REQUIRED_HEADERS.filter(
    (h) => !headers.includes(h),
  );
  if (missingRequired.length > 0) {
    return {
      validRows: [],
      invalidRows: [
        {
          rowNumber: 0,
          field: "headers",
          message: `Missing required columns: ${missingRequired.join(", ")}`,
        },
      ],
      headers,
    };
  }

  const validRows: CsvRow[] = [];
  const invalidRows: ValidationError[] = [];

  for (const { text, rowNumber: rowNum } of lines.slice(1)) {
    const values = parseCsvLine(text);
    // An unquoted comma shifts the text into an extra value, which would be lost.
    if (values.some((value, i) => value !== "" && !headers[i])) {
      invalidRows.push({
        rowNumber: rowNum,
        field: "row",
        message: "Too many values. Put quotes around text or amounts that contain a comma",
      });
      continue;
    }

    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j] ?? ""] = values[j] ?? "";
    }

    const customerName = row.customer_name?.trim() ?? "";
    if (!customerName) {
      invalidRows.push({
        rowNumber: rowNum,
        field: "customer_name",
        message: "Customer name is required",
      });
      continue;
    }

    if (customerName.length > MAX_NAME_LENGTH) {
      invalidRows.push({
        rowNumber: rowNum,
        field: "customer_name",
        message: `Customer name is longer than ${MAX_NAME_LENGTH} characters`,
      });
      continue;
    }

    const type = validateType(row.type ?? "");
    if (!type) {
      invalidRows.push({
        rowNumber: rowNum,
        field: "type",
        message: `Invalid type "${row.type}". Must be "charge" or "payment"`,
      });
      continue;
    }

    const amount = validateAmount(row.amount ?? "");
    if (amount === null) {
      invalidRows.push({
        rowNumber: rowNum,
        field: "amount",
        message: `Invalid amount "${row.amount}". Use a number above zero such as 1500, 1,500 or 1,500.50`,
      });
      continue;
    }

    const date = validateDate(row.date ?? "");
    if (!date) {
      invalidRows.push({
        rowNumber: rowNum,
        field: "date",
        message: `Invalid date "${row.date}". Use YYYY-MM-DD, DD/MM/YYYY or DD-MM-YYYY, not in the future`,
      });
      continue;
    }

    const note = row.note?.trim() ?? "";
    if (note.length > MAX_NOTE_LENGTH) {
      invalidRows.push({
        rowNumber: rowNum,
        field: "note",
        message: `Note is longer than ${MAX_NOTE_LENGTH} characters`,
      });
      continue;
    }

    validRows.push({
      customer_name: customerName,
      customer_phone: row.customer_phone?.trim() ?? "",
      type,
      amount,
      date: date.toISOString(),
      note,
      rowNumber: rowNum,
    });
  }

  return { validRows, invalidRows, headers };
}

export function groupByCustomer(rows: CsvRow[]): CustomerGroup[] {
  const groups = new Map<string, CustomerGroup>();

  for (const row of rows) {
    const key = row.customer_phone
      ? `${row.customer_name.toLowerCase()}|${row.customer_phone}`
      : row.customer_name.toLowerCase();

    if (!groups.has(key)) {
      groups.set(key, {
        customerName: row.customer_name,
        customerPhone: row.customer_phone,
        transactions: [],
        willCreate: false,
      });
    }
    groups.get(key)?.transactions.push(row);
  }

  return Array.from(groups.values());
}
