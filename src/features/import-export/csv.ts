// S-39 — CSV writing for every export path: the safe-cell rule the PRD
// pins (a cell beginning =, +, - or @ is prefixed so no spreadsheet
// executes it on open) and one download helper the list pages, the
// Settings backup and the delete dialog all share.

/** A leading =, +, - or @ marks a cell as a would-be formula. */
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/** A phone number kept as typed. One with a hyphen also needs SPACED_GROUPS, or a
 *  spreadsheet works it out as a subtraction (+880-1711-000000). */
const PLAIN_PHONE = /^\+(?=.*\d)[\d ()-]+$/;

/** A space between two number groups stops a spreadsheet calculating the cell. */
const SPACED_GROUPS = /[\d)] +[\d(]/;

interface CsvNumber { kind: "number"; value: number }
interface CsvPhone { kind: "phone"; value: string }
type CsvCell = string | number | CsvNumber | CsvPhone;

export function csvNumber(value: number): CsvNumber {
  return { kind: "number", value };
}

export function csvPhone(value: string): CsvPhone {
  return { kind: "phone", value };
}

export function escapeCsvCell(value: CsvCell): string {
  if (typeof value === "object" && value.kind === "number") {
    if (!Number.isFinite(value.value)) throw new Error("CSV numbers must be finite");
    return String(value.value);
  }
  let text = typeof value === "object" ? value.value : String(value);
  const plainPhone =
    typeof value === "object" &&
    PLAIN_PHONE.test(text) &&
    (!text.includes("-") || SPACED_GROUPS.test(text));
  // Spreadsheet formula injection: prefix first, THEN quote — the
  // apostrophe must survive inside the quotes.
  if (!plainPhone && FORMULA_PREFIX.test(text)) text = `'${text}`;
  if (/[",\n\r]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function toCsv(
  headers: string[],
  rows: Array<Array<CsvCell>>,
): string {
  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const row of rows) lines.push(row.map(escapeCsvCell).join(","));
  return lines.join("\n");
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
