import { MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { LeaderRow } from "@/components/app/LeaderRow";
import { Monogram } from "@/components/app/Monogram";
import { AgeFlag } from "@/components/app/AgeFlag";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { paths } from "@/lib/paths";
import { CHASE_AFTER_DAYS, formatLastPaymentSub } from "../chase";
import { useCustomerPhones, useLastPayments } from "../hooks";
import { whatsappNumber, whatsappReminderUrl } from "../whatsapp";
import type { DashboardTopDebtor } from "@/features/transactions/api";

export interface ChaseListProps {
  businessId: string;
  customers: DashboardTopDebtor[];
  /** Named in the WhatsApp reminder. */
  businessName?: string;
  lastPaymentsOverride?: Record<string, string | null>;
}

export function ChaseList({
  businessId,
  customers,
  businessName = "",
  lastPaymentsOverride,
}: ChaseListProps) {
  const topDebtors = customers.slice(0, 5);
  const ids = topDebtors.map((c) => c.id);

  const history = useLastPayments(
    businessId,
    lastPaymentsOverride ? [] : ids,
  );
  const payments = lastPaymentsOverride ?? history.data ?? {};
  const historyFailed = !lastPaymentsOverride && history.isError;
  const historyReady = !!lastPaymentsOverride || history.isSuccess;
  const phones = useCustomerPhones(businessId, ids);

  return (
    <Card className="p-6 min-w-0">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold">Who to chase</h2>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Largest balances first. Flagged when nothing was paid for {CHASE_AFTER_DAYS} days.
      </p>
      {(historyFailed || phones.isError) && topDebtors.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">{historyFailed ? "Payment history unavailable" : "Phone numbers unavailable"}</span>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (historyFailed) void history.refetch();
              if (phones.isError) void phones.refetch();
            }}
          >
            Retry
          </Button>
        </div>
      )}

      {topDebtors.length === 0 ? (
        <div className="mt-3 rounded-lg bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">
          All settled — no outstanding balances.
        </div>
      ) : (
        <>
          <div className="mt-1" role="list" aria-label="Who to chase">
            {topDebtors.map((customer) => {
              const lastPaymentAt = payments[customer.id];
              const { sub, days } = historyReady && lastPaymentAt !== undefined
                ? formatLastPaymentSub(lastPaymentAt)
                : { sub: "—", days: null };
              const phone = phones.data?.[customer.id];
              const number = whatsappNumber(phone ?? null);
              const phoneNote = !phones.data || number
                ? ""
                : phone?.trim()
                  ? " · phone not usable for WhatsApp"
                  : " · no phone number";
              const reminderLabel = `Send WhatsApp reminder to ${customer.name}`;

              return (
                <LeaderRow
                  key={customer.id}
                  size="lg"
                  tone="receivable"
                  leading={<Monogram name={customer.name} tone="receivable" />}
                  label={
                    <Link
                      to={paths.customerDetail(businessId, customer.id)}
                      className="block w-full truncate underline-offset-4 hover:text-primary hover:underline pointer-coarse:before:absolute pointer-coarse:before:inset-0 pointer-coarse:min-h-11 pointer-coarse:flex pointer-coarse:items-center"
                    >
                      {customer.name}
                    </Link>
                  }
                  sub={`${sub}${phoneNote}`}
                  trailing={
                    // Narrow screens: a second line, so the name keeps the row's width.
                    <div className="contents max-sm:col-start-2 max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:gap-x-2.5">
                      <AgeFlag days={days} />
                      {number && (
                        // z-10 keeps it above the name link's full-row touch overlay.
                        <a
                          href={whatsappReminderUrl(number, {
                            customer: customer.name,
                            business: businessName,
                            balance: customer.balance,
                            days,
                          })}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={reminderLabel}
                          title={reminderLabel}
                          className="relative z-10 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground pointer-coarse:min-h-11 pointer-coarse:min-w-11"
                        >
                          <MessageCircle className="size-4" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  }
                  amount={customer.balance}
                  className="relative max-sm:grid max-sm:grid-cols-[auto_minmax(0,1fr)_auto] max-sm:[&>.min-w-0]:col-span-2 max-sm:[&>.leader-dots]:hidden"
                />
              );
            })}
          </div>

          <div className="mt-4 border-t border-border pt-3">
            <Link
              to={`${paths.customers(businessId)}?status=owes&sort=balance-desc`}
              className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground touch-target"
            >
              See all customers who owe &rarr;
            </Link>
          </div>
        </>
      )}
    </Card>
  );
}
