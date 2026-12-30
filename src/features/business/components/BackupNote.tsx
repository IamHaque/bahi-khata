/** What a backup holds and leaves out, shown wherever one is offered. */
export function BackupNote() {
  return (
    <p className="mt-1 text-sm text-muted-foreground">
      Includes archived customers and voided entries. Does not include change
      history, recently deleted items or members.
    </p>
  );
}
