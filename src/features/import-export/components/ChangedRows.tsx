import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { ChangedRow, EntryField } from "../matchImport";
import type { Choice, Choices } from "../reviewImport";
import { EntryValues } from "./EntryList";
import { PagedRows } from "./PagedRows";

const CHANGED: Record<EntryField, string> = {
  type: "Type changed",
  day: "Date changed",
  amount: "Amount changed",
  note: "Note changed",
};

// The chosen item looks like the chosen option of a SegmentedField.
const CHOICE_ITEM =
  "pointer-coarse:min-h-11 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary aria-pressed:hover:text-primary-foreground";

export function ChangedRows({
  rows,
  choices,
  onChoose,
}: {
  rows: ChangedRow[];
  choices: Choices;
  onChoose: (rowNumbers: number[], choice: Choice) => void;
}) {
  if (rows.length === 0) return null;
  // Every changed row, shown or not.
  const chooseAll = (choice: Choice, from = rows) =>
    onChoose(from.map(({ row }) => row.rowNumber), choice);
  const clear = rows.filter(({ unclear }) => !unclear);

  return (
    <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
      <h3 className="font-heading text-sm font-medium text-foreground">
        Looks changed ({rows.length})
      </h3>
      <p>
        These rows are close to an entry already in your ledger. Choose what to
        do with each one.
      </p>
      <p>
        Update changes the recorded entry and keeps its old values in the
        history. Add as new keeps the recorded entry, so both will count. Skip
        leaves your ledger as it is.
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        {clear.length > 0 && (
          <Button variant="outline" onClick={() => chooseAll("update", clear)}>
            Update all
          </Button>
        )}
        <Button variant="outline" onClick={() => chooseAll("add")}>
          Add all as new
        </Button>
        <Button variant="outline" onClick={() => chooseAll("skip")}>
          Skip all
        </Button>
      </div>
      <PagedRows items={rows}>
        {(shown) => (
          <ul className="mt-3 space-y-3">
            {shown.map(({ row, unclear, candidateCount, candidates }) => {
              const choice = choices.get(row.rowNumber);
              return (
                <li
                  key={row.rowNumber}
                  className="space-y-2 rounded-lg border border-border p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 break-words font-medium text-foreground">
                      Row {row.rowNumber}: {row.customer_name}
                    </span>
                    {unclear && <StatusBadge label="Unclear" tone="warning" />}
                  </div>
                  {unclear && (
                    <p>
                      {candidateCount === 1
                        ? "1 recorded entry is close to this row"
                        : `${candidateCount} recorded entries are close to this row`}
                    </p>
                  )}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <p className="text-xs font-medium">In your ledger</p>
                      {candidates.map(({ entry, changedField }) => (
                        <div key={entry.id} className="space-y-1">
                          <EntryValues
                            type={entry.type}
                            date={entry.occurred_at}
                            amount={entry.amount}
                            note={entry.note}
                          />
                          <p className="font-medium text-foreground">
                            {CHANGED[changedField]}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-medium">In the file</p>
                      <EntryValues {...row} />
                    </div>
                  </div>
                  <ToggleGroup
                    variant="outline"
                    aria-label={`Row ${row.rowNumber}: what to do`}
                    value={choice ? [choice] : []}
                    onValueChange={(next) => {
                      // Pressing the pressed item empties the group: ignore it.
                      const picked = next[0] as Choice | undefined;
                      if (picked) onChoose([row.rowNumber], picked);
                    }}
                  >
                    {!unclear && (
                      <ToggleGroupItem value="update" className={CHOICE_ITEM}>
                        Update
                      </ToggleGroupItem>
                    )}
                    <ToggleGroupItem value="add" className={CHOICE_ITEM}>
                      Add as new
                    </ToggleGroupItem>
                    <ToggleGroupItem value="skip" className={CHOICE_ITEM}>
                      Skip
                    </ToggleGroupItem>
                  </ToggleGroup>
                </li>
              );
            })}
          </ul>
        )}
      </PagedRows>
    </div>
  );
}
