import type { DuplicateWarning } from "../reviewImport";
import { PagedRows } from "./PagedRows";

export function DuplicateCustomers({ duplicates }: { duplicates: DuplicateWarning[] }) {
  if (duplicates.length === 0) return null;
  return (
    <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
      <h3 className="font-heading text-sm font-medium text-foreground">
        Possible duplicate customers ({duplicates.length})
      </h3>
      <PagedRows items={duplicates}>
        {(shown) => (
          <ul className="mt-3 space-y-2">
            {shown.map(({ name, existing, same }, index) => (
              <li key={index} className="break-words">
                {`${name} will be added as a new customer, but ${existing.name}${existing.archived_at ? " (archived)" : ""} (${existing.phone || "no phone"}) has the same ${same}. To use the existing customer, make the name and phone match in your file and choose it again.`}
              </li>
            ))}
          </ul>
        )}
      </PagedRows>
    </div>
  );
}
