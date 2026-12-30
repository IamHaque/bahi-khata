import type { ReactNode } from "react";
import { StatusBadge } from "@/components/app/StatusBadge";
import { TypeBadge } from "@/components/app/TypeBadge";
import { formatDate, formatMoney } from "@/lib/format";
import type { TransactionType } from "@/types";
import { PagedRows } from "./PagedRows";

/** One entry's type, date, amount and note. */
export function EntryValues({
  type,
  date,
  amount,
  note,
}: {
  type: TransactionType;
  date: string;
  amount: number;
  note: string | null;
}) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <TypeBadge type={type} />
      <span>{formatDate(date)}</span>
      <span className="font-medium tabular-nums text-foreground">
        {formatMoney(amount)}
      </span>
      <span className="min-w-0 break-words">{note?.trim() || "No note"}</span>
    </span>
  );
}

export interface ListedEntry {
  key: string | number;
  who: string;
  type: TransactionType;
  date: string;
  amount: number;
  note: string | null;
  voided?: boolean;
}

/** "Already recorded" and "In your ledger but not in this file". */
export function EntryList({
  title,
  items,
  children,
}: {
  title: string;
  items: ListedEntry[];
  /** The explanation under the heading. */
  children: ReactNode;
}) {
  if (items.length === 0) return null;
  return (
    <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
      <h3 className="font-heading text-sm font-medium text-foreground">
        {title} ({items.length})
      </h3>
      {children}
      <PagedRows items={items}>
        {(shown) => (
          <ul className="mt-3 divide-y divide-border">
            {shown.map((item) => (
              <li key={item.key} className="space-y-1 py-2">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 break-words font-medium text-foreground">
                    {item.who}
                  </span>
                  {item.voided && <StatusBadge label="Voided" tone="muted" />}
                </span>
                <EntryValues {...item} />
              </li>
            ))}
          </ul>
        )}
      </PagedRows>
    </div>
  );
}
