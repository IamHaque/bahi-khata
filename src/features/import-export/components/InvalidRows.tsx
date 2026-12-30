import type { ValidationError } from "@/lib/csv-import";
import { PagedRows } from "./PagedRows";

export function InvalidRows({ rows }: { rows: ValidationError[] }) {
  if (rows.length === 0) return null;
  return (
    <div className="rounded-lg border border-destructive/40 bg-card p-4">
      <h3 className="font-heading text-sm font-medium text-destructive">
        Rows with errors ({rows.length})
      </h3>
      <PagedRows items={rows}>
        {(shown) => (
          <div className="overflow-x-auto">
            <table aria-label="Rows with errors" className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th scope="col" className="py-2 font-medium">
                    Row
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    Field
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    Problem
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => (
                  <tr key={`${row.rowNumber}-${row.field}-${row.message}`}>
                    <td className="py-2 text-muted-foreground">{row.rowNumber}</td>
                    <td className="py-2 text-muted-foreground">{row.field}</td>
                    <td className="py-2">{row.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PagedRows>
    </div>
  );
}
