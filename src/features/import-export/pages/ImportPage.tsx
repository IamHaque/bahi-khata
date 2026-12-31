import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Upload } from "lucide-react";
import { EmptyState } from "@/components/app/EmptyState";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/features/business/hooks";
import { useScopedBusinessId } from "@/features/business/useScopedBusinessId";
import { getAllCustomerBalances } from "@/features/transactions/api";
import { toAppError } from "@/lib/AppError";
import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { parseAndValidateCsv } from "@/lib/csv-import";
import { ImportOutcome, type Outcome } from "../components/ImportOutcome";
import { ImportReviewStep } from "../components/ImportReviewStep";
import {
  useImportCustomers,
  useImportHistory,
  useRefreshImportedLists,
} from "../hooks";
import { getLastImport, getRecordedEntries } from "../api";
import {
  buildReview,
  fileRange,
  selectRows,
  type Choice,
  type Choices,
  type ImportReview,
} from "../reviewImport";

// S-38 — the CSV import, rebuilt on the business model: a four-step
// flow (Upload → Review → Import → Done) where the WHOLE file is
// validated and compared with the ledger before anything is written,
// the review shows what will be added, skipped or changed (R7), a
// partial import is an explicit choice, and the commit is
// ONE atomic RPC (import_entries) — it saves everything or nothing,
// though a lost reply leaves unknown which (R8).
//
// All v1 import rules stay in force through the shared v1 parser
// (lib/csv-import.ts): whole-file validation, de-duplication by name
// plus phone, dates preserved as history, source = import.

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_DATA_ROWS = 10_000;

const TEMPLATE_CSV = [
  "customer_name,customer_phone,type,amount,date,note",
  "Asha Verma,01711 111111,charge,1500,2024-01-15,Milk January",
  "Asha Verma,01711 111111,payment,500,2024-01-20,bKash",
].join("\n");

const STEP_LABELS = ["Upload", "Review", "Import", "Done"] as const;
type Step = "upload" | "review" | "importing" | "done";
const STEP_ORDER: Record<Step, number> = {
  upload: 0,
  review: 1,
  importing: 2,
  done: 3,
};

type ParsedFile = ReturnType<typeof parseAndValidateCsv>;

export function ImportPage() {
  const businessId = useScopedBusinessId() ?? "";
  const { can } = usePermissions();
  const customersQuery = useImportCustomers(businessId);
  const importMutation = useImportHistory(businessId);
  const refreshLists = useRefreshImportedLists(businessId);
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("upload");
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [loaded, setLoaded] = useState<{
    parsed: ParsedFile;
    review: ImportReview;
    balances: Record<string, number>;
    lastImport: number | null;
  } | null>(null);
  const [choices, setChoices] = useState<Choices>(new Map());
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [checkedAfter, setCheckedAfter] = useState<"lost" | "refused" | null>(
    null,
  );

  const selection = useMemo(
    () => loaded && selectRows(loaded.review, choices, loaded.balances),
    [loaded, choices],
  );

  function choose(rowNumbers: number[], choice: Choice) {
    setChoices((current) => {
      const next = new Map(current);
      for (const rowNumber of rowNumbers) next.set(rowNumber, choice);
      return next;
    });
  }

  function reset() {
    setStep("upload");
    setFileName(null);
    setFileError(null);
    setLoaded(null);
    setChoices(new Map());
    setOutcome(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function downloadTemplate() {
    const blob = new Blob([TEMPLATE_CSV], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "bahikhata-import-template.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  /** Reads the ledger fresh and compares the file with it. */
  async function compareWithLedger(parsed: ParsedFile) {
    // Before the other reads, so an import finishing during them is refused.
    const lastImport = await getLastImport(businessId);
    const range = fileRange(parsed.validRows);
    const [customers, balances, entries] = await Promise.all([
      customersQuery.refetch(),
      getAllCustomerBalances(businessId),
      range ? getRecordedEntries(businessId, range) : [],
    ]);
    if (customers.error) throw customers.error;
    const review = buildReview(parsed, customers.data ?? [], entries);
    return { review, balances, lastImport };
  }

  async function handleFile(file: File) {
    setFileError(null);

    // Both limits are checked BEFORE the row parsing, as the PRD pins.
    if (file.size > MAX_FILE_BYTES) {
      setFileError(
        `File is too large. The limit is 5 MB (this file is ${(file.size / (1024 * 1024)).toFixed(1)} MB).`,
      );
      return;
    }

    const content = await file.text();
    const dataRows =
      content.split(/\r?\n/).filter((line) => line.trim() !== "").length - 1;
    if (dataRows > MAX_DATA_ROWS) {
      setFileError(
        `File has too many rows. The limit is ${MAX_DATA_ROWS.toLocaleString("en-IN")} rows (this file has ${dataRows.toLocaleString("en-IN")}).`,
      );
      return;
    }

    const parsed = parseAndValidateCsv(content);

    // An unread ledger would silently record everything twice: compare
    // with it fresh, or refuse the review entirely.
    setChecking(true);
    try {
      setLoaded({ parsed, ...(await compareWithLedger(parsed)) });
    } catch {
      setFileError(
        "Could not read this business's current records. Check the connection and try the file again.",
      );
      return;
    } finally {
      setChecking(false);
    }
    setChoices(new Map());
    setCheckedAfter(null);
    setFileName(file.name);
    setStep("review");
  }

  async function runImport() {
    if (!loaded || !selection || selection.undecided > 0) return;
    if (selection.rows.length + selection.updates.length === 0) return;
    setOutcome(null);
    setStep("importing");
    try {
      await importMutation.mutateAsync({
        customers: selection.newCustomers,
        transactions: selection.rows.map((row) => ({
          customer_name: row.customer_name,
          customer_phone: row.customer_phone,
          type: row.type,
          amount: row.amount,
          occurred_at: row.date,
          note: row.note,
        })),
        updates: selection.updates,
        lastImport: loaded.lastImport,
      });
      setStep("done");
    } catch (err) {
      // Only a reply from the database, or a refusal before sending,
      // proves that nothing was saved.
      const error = toAppError(err);
      setOutcome(
        error.answered || error.code === "forbidden"
          ? { kind: "refused", message: error.message, answered: error.answered }
          : { kind: "unknown", checking: false, failed: false },
      );
    }
  }

  // The old review is unreachable until this succeeds: importing from it
  // could record the file twice.
  async function checkAgain() {
    if (!loaded) return;
    setStep("importing");
    // A refusal stays on screen while checking: nothing about it was lost.
    setOutcome((current) =>
      current?.kind === "refused"
        ? { ...current, checking: true, failed: false }
        : { kind: "unknown", checking: true, failed: false },
    );
    refreshLists();
    try {
      const fresh = await compareWithLedger(loaded.parsed);
      setLoaded({ parsed: loaded.parsed, ...fresh });
    } catch {
      setOutcome((current) =>
        current?.kind === "refused"
          ? { ...current, checking: false, failed: true }
          : { kind: "unknown", checking: false, failed: true },
      );
      return;
    }
    // The rows these belonged to may have moved to another group.
    setChoices(new Map());
    setCheckedAfter(outcome?.kind === "refused" ? "refused" : "lost");
    setOutcome(null);
    setStep("review");
  }

  // S-21: the viewer's page is the message itself — readable, with no
  // upload UI to reach and nothing to click.
  if (!can("importTransactions")) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
        <PageHeader title="Import" />
        <EmptyState
          title="Import needs Editor or Owner access"
          description="Your role can read this business but not change it. Ask an owner if you need to import history."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <PageHeader
        title="Import"
        description="Bring a notebook export into this business: one CSV of charges and payments, fully checked before anything is written."
      >
        <Button variant="outline" onClick={downloadTemplate}>
          Download template
        </Button>
      </PageHeader>

      {/* L-11: the flow really is a sequence — current step in primary,
          finished steps ticked in success, upcoming steps muted. */}
      <ol className="flex flex-wrap gap-4 text-sm" aria-label="Import steps">
        {STEP_LABELS.map((label, index) => {
          const state =
            STEP_ORDER[step] > index
              ? "done"
              : STEP_ORDER[step] === index
                ? "current"
                : "upcoming";
          const current = state === "current";
          return (
            <li
              key={label}
              aria-current={current ? "step" : undefined}
              className={cn(
                "flex items-center gap-1.5",
                current
                  ? "font-medium text-foreground"
                  : "text-muted-foreground",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex size-5 items-center justify-center rounded-full text-xs",
                  current
                    ? "bg-primary text-primary-foreground"
                    : state === "done"
                      ? "bg-success/10 text-success dark:bg-success/8"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {state === "done" ? <Check className="size-3" /> : index + 1}
              </span>
              {label}
            </li>
          );
        })}
      </ol>

      {step === "upload" && (
        <section className="rounded-lg border border-border bg-card p-6">
          <label
            htmlFor="import-file"
            className="flex cursor-pointer flex-col items-center gap-2 rounded-sm border border-dashed border-input bg-card p-8 text-center hover:bg-accent-wash"
          >
            <Upload aria-hidden className="size-6 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">
              Choose a CSV file
            </span>
            <span className="text-xs text-muted-foreground">
              Headers: customer_name, customer_phone, type, amount, date,
              note. Up to 5 MB or {MAX_DATA_ROWS.toLocaleString("en-IN")}{" "}
              rows.
            </span>
          </label>
          <input
            id="import-file"
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            disabled={checking}
            onChange={(event) => {
              const file = event.target.files?.[0];
              // Browsers send no event when the same file is chosen twice.
              event.target.value = "";
              if (file) void handleFile(file);
            }}
          />
          {checking && (
            <p role="status" className="mt-4 text-sm text-muted-foreground">
              Checking what is already recorded…
            </p>
          )}
          {fileError && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {fileError}
            </p>
          )}
        </section>
      )}

      {step === "review" && loaded && selection && (
        <ImportReviewStep
          fileName={fileName ?? ""}
          review={loaded.review}
          selection={selection}
          choices={choices}
          onChoose={choose}
          onImport={() => void runImport()}
          onReset={reset}
          checkedAfter={checkedAfter}
          onCheckAgain={() => void checkAgain()}
        />
      )}

      {step === "importing" && (
        <section className="rounded-lg border border-border bg-card p-6 text-sm">
          {outcome ? (
            <ImportOutcome
              outcome={outcome}
              onRetry={() => void runImport()}
              onBack={() => setStep("review")}
              onCheckAgain={() => void checkAgain()}
            />
          ) : (
            <p role="status">
              {selection && selection.rows.length === 0
                ? `Updating ${selection.updates.length} ${selection.updates.length === 1 ? "entry" : "entries"}…`
                : `Importing ${selection?.rows.length ?? 0} transactions across ${selection?.customers.filter((c) => c.transactions > 0).length ?? 0} customers…`}
            </p>
          )}
        </section>
      )}

      {step === "done" && loaded && selection && importMutation.data && (
        <section className="space-y-4 rounded-lg border border-border bg-card p-6">
          <h3 className="font-heading text-base font-semibold text-foreground">
            {loaded.review.invalidRows.length > 0
              ? "Partial import complete"
              : "Import complete"}
          </h3>
          <ul className="space-y-1 text-sm text-muted-foreground">
            <li>
              Imported {importMutation.data.transactions_created}{" "}
              transactions.
            </li>
            <li>
              Created {importMutation.data.customers_created} new
              customers.
            </li>
            {importMutation.data.transactions_updated > 0 && (
              <li>
                {importMutation.data.transactions_updated === 1
                  ? "1 entry updated."
                  : `${importMutation.data.transactions_updated} entries updated.`}
              </li>
            )}
            {loaded.review.invalidRows.length > 0 && (
              <li>
                {loaded.review.invalidRows.length} row(s) were skipped due to
                errors.
              </li>
            )}
            {loaded.review.match.recorded.length > 0 && (
              <li>
                {loaded.review.match.recorded.length === 1
                  ? "1 row was already recorded and skipped."
                  : `${loaded.review.match.recorded.length} rows were already recorded and skipped.`}
              </li>
            )}
            {selection.skipped > 0 && (
              <li>
                {selection.skipped === 1
                  ? "1 changed row was skipped."
                  : `${selection.skipped} changed rows were skipped.`}
              </li>
            )}
          </ul>
          <div className="flex gap-3">
            <Button onClick={reset}>Import another file</Button>
            <Button
              variant="outline"
              onClick={() => navigate(paths.customers(businessId))}
            >
              View customers
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
