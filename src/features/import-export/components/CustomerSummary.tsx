import { StatusBadge } from "@/components/app/StatusBadge";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { matchKey, type CustomerPreview } from "../reviewImport";
import { PagedRows } from "./PagedRows";

export function CustomerSummary({ customers }: { customers: CustomerPreview[] }) {
  if (customers.length === 0) return null;
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <h3 className="font-heading text-sm font-medium text-foreground">
        Per-customer summary
      </h3>
      <PagedRows items={customers}>
        {(shown) => (
          <div className="overflow-x-auto">
            <table aria-label="Per-customer summary" className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th scope="col" className="py-2 font-medium">
                    Customer
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    Transactions
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    Resulting balance
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((customer) => (
                  <tr
                    key={matchKey(customer.name, customer.phone)}
                    className="border-b border-border/50 last:border-0"
                  >
                    <td className="py-2">
                      <span className="font-medium text-foreground">
                        {customer.name}
                      </span>
                      {customer.phone && (
                        <span className="ml-2 text-muted-foreground">
                          {customer.phone}
                        </span>
                      )}
                    </td>
                    <td className="py-2 text-muted-foreground">
                      {customer.transactions}
                    </td>
                    <td
                      className={cn(
                        "py-2 font-medium",
                        customer.resultingBalance > 0
                          ? "text-receivable"
                          : customer.resultingBalance < 0
                            ? "text-credit"
                            : "text-muted-foreground",
                      )}
                    >
                      {formatMoney(customer.resultingBalance)}
                    </td>
                    <td className="py-2">
                      <StatusBadge
                        label={customer.existing ? "Existing" : "New"}
                        tone={customer.existing ? "muted" : "neutral"}
                      />
                    </td>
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
