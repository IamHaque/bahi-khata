import { Button } from "@/components/ui/button";

export type Outcome =
  /** `answered`: the database refused it, so the ledger may have moved on. */
  | { kind: "refused"; message: string; answered: boolean; checking?: boolean; failed?: boolean }
  | { kind: "unknown"; checking: boolean; failed: boolean };

/** An import that did not report success: refused, or its reply was lost. */
export function ImportOutcome({
  outcome,
  onRetry,
  onBack,
  onCheckAgain,
}: {
  outcome: Outcome;
  onRetry: () => void;
  onBack: () => void;
  onCheckAgain: () => void;
}) {
  if (outcome.kind === "refused") {
    return (
      <div className="space-y-4">
        <p role="alert" className="text-destructive">
          {outcome.message} — nothing was imported; the whole file was rolled
          back.
        </p>
        {outcome.failed && (
          <p role="alert" className="text-destructive">
            Could not read your ledger. Check the connection and try again.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          {outcome.answered && (
            <Button onClick={onCheckAgain} disabled={outcome.checking}>
              Check again
            </Button>
          )}
          <Button onClick={onRetry} disabled={outcome.checking}>Try again</Button>
          <Button variant="outline" onClick={onBack} disabled={outcome.checking}>
            Back to review
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div role="alert" className="space-y-2 text-destructive">
        <p>
          The connection was lost before the reply arrived. We do not know
          whether the import was saved.
        </p>
        <p>Check again reads your ledger first, so nothing is added twice.</p>
        {outcome.failed && (
          <p>Could not read your ledger. Check the connection and try again.</p>
        )}
      </div>
      {outcome.checking ? (
        <p role="status">Checking your ledger…</p>
      ) : (
        <Button onClick={onCheckAgain}>Check again</Button>
      )}
    </div>
  );
}
