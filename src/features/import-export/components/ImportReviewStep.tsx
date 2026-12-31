import { useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import type { Choice, Choices, ImportReview, ImportSelection } from "../reviewImport";
import { ChangedRows } from "./ChangedRows";
import { CustomerSummary } from "./CustomerSummary";
import { DuplicateCustomers } from "./DuplicateCustomers";
import { EntryList } from "./EntryList";
import { InvalidRows } from "./InvalidRows";
import { ReviewSummary } from "./ReviewSummary";

interface ImportReviewStepProps {
  fileName: string;
  review: ImportReview;
  selection: ImportSelection;
  choices: Choices;
  onChoose: (rowNumbers: number[], choice: Choice) => void;
  onImport: () => void;
  onReset: () => void;
  /** Set once "Check again" rebuilt this review: what it followed. */
  checkedAfter: "lost" | "refused" | null;
  onCheckAgain: () => void;
}

export function ImportReviewStep({
  fileName,
  review,
  selection,
  choices,
  onChoose,
  onImport,
  onReset,
  checkedAfter,
  onCheckAgain,
}: ImportReviewStepProps) {
  const reasonId = useId();
  const noteRef = useRef<HTMLDivElement>(null);
  // "Check again" unmounts the pressed button: move focus so the note is read.
  useEffect(() => noteRef.current?.focus(), []);
  const { match, range, customersByKey } = review;
  const { rows, undecided } = selection;
  const updating = selection.updates.length;
  const allInvalid =
    match.recorded.length + match.changed.length + match.fresh.length === 0;
  const nothingNew =
    !allInvalid && rows.length === 0 && updating === 0 && undecided === 0;
  const canImport = !allInvalid && !nothingNew;
  const names = new Map([...customersByKey.values()].map((c) => [c.id, c.name]));

  return (
    <section className="space-y-4">
      {checkedAfter && (
        <div
          ref={noteRef}
          tabIndex={-1}
          className="space-y-2 rounded-lg border border-border bg-card p-4 text-sm text-foreground"
        >
          <p>
            Your ledger was checked again.
            {/* A refused try saved nothing. */}
            {checkedAfter === "lost" &&
              " Rows saved by the earlier try are under Already recorded."}
          </p>
          {checkedAfter === "lost" && canImport && (
            <>
              <p>
                A slow import may still be finishing. Wait a minute and check
                again before you import.
              </p>
              <Button variant="outline" onClick={onCheckAgain}>
                Check again
              </Button>
            </>
          )}
        </div>
      )}
      <ReviewSummary fileName={fileName} review={review} selection={selection} />
      <ChangedRows rows={match.changed} choices={choices} onChoose={onChoose} />
      <DuplicateCustomers duplicates={review.duplicates} />
      <CustomerSummary customers={selection.customers} />
      <InvalidRows rows={review.invalidRows} />
      <EntryList
        title="Already recorded"
        items={match.recorded.map(({ row, entry }) => ({
          key: row.rowNumber,
          who: `Row ${row.rowNumber}: ${row.customer_name}`,
          type: row.type,
          date: row.date,
          amount: row.amount,
          note: row.note,
          voided: entry.status === "voided",
        }))}
      >
        <p>These are in your ledger and will not be added again.</p>
        {match.recorded.some(({ entry }) => entry.status === "voided") && (
          <p>Voided entries stay voided. An import never brings them back.</p>
        )}
      </EntryList>
      <EntryList
        title="In your ledger but not in this file"
        items={match.missing.map((entry) => ({
          key: entry.id,
          who: names.get(entry.customer_id) ?? "",
          type: entry.type,
          date: entry.occurred_at,
          amount: entry.amount,
          note: entry.note,
        }))}
      >
        <p>
          These came from an earlier import and fall inside this file's dates.
          Nothing will happen to them. If one is wrong, void it in the
          customer's ledger.
        </p>
      </EntryList>

      <div className="space-y-2 text-sm">
        {range && !allInvalid && (
          <p className="text-muted-foreground">
            Only entries between {formatDate(range.first)} and{" "}
            {formatDate(range.last)} were compared. A row whose date you moved
            outside that range counts as new.
          </p>
        )}
        <p className="font-medium text-foreground">
          {allInvalid
            ? "Nothing to import — fix the rows above and upload the file again."
            : nothingNew
              ? "Nothing new to import. Every row is already recorded or skipped."
              : "Nothing is saved until you click Import. It is all-or-nothing."}
        </p>
        {undecided > 0 && (
          <p id={reasonId} className="text-muted-foreground">
            Choose Update, Add as new or Skip for {undecided} changed{" "}
            {undecided === 1 ? "row" : "rows"} first.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {canImport && (
          <Button
            onClick={onImport}
            disabled={undecided > 0}
            aria-describedby={undecided > 0 ? reasonId : undefined}
          >
            {updating === 0
              ? `Import ${rows.length} ${rows.length === 1 ? "transaction" : "transactions"}`
              : rows.length > 0
                ? `Import ${rows.length} and update ${updating}`
                : `Update ${updating} ${updating === 1 ? "entry" : "entries"}`}
          </Button>
        )}
        <Button variant="outline" onClick={onReset}>
          Choose another file
        </Button>
      </div>
    </section>
  );
}
