import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/app/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { AppError } from "@/lib/AppError";
import { toastError } from "@/lib/toast";
import { formatDate, formatMoney } from "@/lib/format";
import { useDeleteTransaction } from "../hooks";
import { useRestoreDeleted } from "@/features/deleted-items/hooks";
import type { TransactionStatus, TransactionType } from "@/types";

/** The slice of a row the dialog needs: identity, size and status. */
export interface DeletableTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  occurred_at: string;
  customer_name: string;
  status: TransactionStatus;
}

interface DeleteTransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  businessId: string;
  /** The row being deleted; null while the dialog is closed. */
  transaction: DeletableTransaction | null;
  /** The customer's balance now; leave out when it is not known. */
  currentBalance?: number | null;
  /** Shown as a "Void instead" link; omit to hide it. */
  onVoidInstead?: (id: string) => void;
}

/** In whole paise, so 0.3 minus 0.1 is exactly 0.2. */
function balanceSentence(t: DeletableTransaction, current: number | null | undefined): string {
  if (current == null) return "";
  if (t.status === "voided") return `, and ${t.customer_name}'s balance will stay ${formatMoney(current)}`;
  const effect = Math.round(t.amount * 100) * (t.type === "charge" ? 1 : -1);
  const after = (Math.round(current * 100) - effect) / 100;
  return `, and ${t.customer_name}'s balance will change from ${formatMoney(current)} to ${formatMoney(after)}`;
}

/**
 * v3 (S-54) — the owner's hard delete, with the escape hatch always in
 * view: the Void instead link for anyone who only wanted the row out of
 * the totals. ConfirmDialog closes the moment confirm is pressed, so
 * the mutation resolves behind the scenes; the success toast carries a
 * 10-second Undo wired to restore_deleted (the database's jsonb report
 * decides whether "Restored" is honest).
 */
export function DeleteTransactionDialog({
  open,
  onOpenChange,
  businessId,
  transaction,
  currentBalance,
  onVoidInstead,
}: DeleteTransactionDialogProps) {
  const [reason, setReason] = useState("");
  const remove = useDeleteTransaction(businessId);
  const restore = useRestoreDeleted(businessId);

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  if (!transaction) return null;

  const typeLabel = transaction.type === "charge" ? "Charge" : "Payment";
  const description = `${typeLabel} of ${formatMoney(transaction.amount)} for ${transaction.customer_name} on ${formatDate(transaction.occurred_at)} will be removed${balanceSentence(transaction, currentBalance)}. You can restore it from Recently deleted.`;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete this transaction?"
      description={description}
      confirmLabel="Delete transaction"
      cancelLabel="Keep it"
      tone="destructive"
      onConfirm={() => {
        const trimmed = reason.trim();
        remove.mutate(
          { id: transaction.id, reason: trimmed === "" ? null : trimmed },
          {
            onSuccess: (logId) => {
              toast.success("Transaction deleted", {
                duration: 10_000,
                action: {
                  label: "Undo",
                  onClick: () => {
                    restore.mutate(logId, {
                      onSuccess: () => toast.success("Restored"),
                      onError: (err) => toastError("restore the transaction", err),
                    });
                  },
                },
              });
            },
            onError: (err) => {
              // The database's own message wins (e.g. the 22001
              // validation on a reason); anything else gets the shared
              // fallback form.
              if (err instanceof AppError) toast.error(err.message);
              else toastError("delete the transaction");
            },
          },
        );
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="delete-reason">Reason (optional)</Label>
        <Input
          id="delete-reason"
          value={reason}
          maxLength={200}
          placeholder="Why is this being deleted?"
          onChange={(e) => setReason(e.target.value)}
        />
      </div>

      {onVoidInstead && (
        <div className="space-y-1.5">
          <p className="text-sm text-muted-foreground">
            Not sure? Void it instead. A voided entry stays visible, crossed
            out.
          </p>
          <button
            type="button"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline pointer-coarse:min-h-11"
            onClick={() => {
              onOpenChange(false);
              onVoidInstead(transaction.id);
            }}
          >
            Void instead
          </button>
        </div>
      )}
    </ConfirmDialog>
  );
}
