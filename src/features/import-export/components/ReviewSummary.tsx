import { formatDate } from "@/lib/format";
import type { ImportReview, ImportSelection } from "../reviewImport";

export function ReviewSummary({
  fileName,
  review,
  selection,
}: {
  fileName: string;
  review: ImportReview;
  selection: ImportSelection;
}) {
  const { rowsRead, range, match, invalidRows } = review;
  const adding = selection.rows.length;
  const customers = selection.customers.filter((c) => c.transactions > 0).length;
  const updating = selection.updates.length;
  const counts = [
    ["To be added", adding],
    ["Already recorded", match.recorded.length],
    ["Looks changed", match.changed.length],
    ["Problems", invalidRows.length],
  ] as const;

  return (
    <div className="space-y-2 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
      <p className="break-words text-foreground">
        {fileName}: {rowsRead} {rowsRead === 1 ? "row" : "rows"} read. {adding}{" "}
        will be added for {customers}{" "}
        {customers === 1 ? "customer" : "customers"}.
        {updating > 0 && (
          <span>
            {" "}
            {`${updating} recorded ${updating === 1 ? "entry" : "entries"} will be updated.`}
          </span>
        )}
      </p>
      {range && (
        <p>
          Dates in this file: {formatDate(range.first)} to{" "}
          {formatDate(range.last)}. Dates such as 05/01/2024 are read day first:
          5 January 2024.
        </p>
      )}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {counts.map(([label, count]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="text-lg font-semibold tabular-nums text-foreground">
              {count}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
