type BusinessScope = [string, string] | [];

function scope(businessId?: string): BusinessScope {
  return businessId ? ["business", businessId] : [];
}

export const customerKeys = {
  all: (businessId?: string) => [...scope(businessId), "customers"],
  list: (businessId?: string) => [...customerKeys.all(businessId), "list"],
  // The S-28 list view: server-side search/filter/sort/paging. Separate
  // key from `list` (the unfiltered picker feed) so the two never share
  // a cache entry with different query functions.
  pagedList: (businessId?: string) => [...customerKeys.all(businessId), "paged"],
  detail: (id: string, businessId?: string) => [
    ...customerKeys.all(businessId),
    id,
  ],
  balances: (businessId?: string) => [
    ...customerKeys.all(businessId),
    "balances",
  ],
  balance: (id: string, businessId?: string) => [
    ...customerKeys.balances(businessId),
    id,
  ],
};

export const transactionKeys = {
  all: (businessId?: string) => [...scope(businessId), "transactions"],
  list: (businessId?: string) => [
    ...transactionKeys.all(businessId),
    "list",
  ],
  detail: (id: string, businessId?: string) => [
    ...transactionKeys.all(businessId),
    id,
  ],
  byCustomer: (customerId: string, businessId?: string) => [
    ...transactionKeys.all(businessId),
    "customer",
    customerId,
  ],
  // S-35: the server-side transactions page — the detailed list
  // (paged, filtered) and the rollup (summarized periods + totals
  // footer). Separate keys because the two query different shapes.
  pagedList: (businessId?: string) => [
    ...transactionKeys.all(businessId),
    "paged",
  ],
  rollup: (businessId?: string) => [
    ...transactionKeys.all(businessId),
    "rollup",
  ],
  summary: (businessId: string) => [
    ...transactionKeys.all(businessId),
    "summary",
  ],
  history: (transactionId: string, businessId?: string) => [
    ...transactionKeys.all(businessId),
    "history",
    transactionId,
  ],
};

// User-level (not business-scoped): how the app discovers businesses.
export const businessKeys = {
  memberships: () => ["memberships"] as const,
  detail: (businessId: string) => ["businessDetail", businessId] as const,
  impact: (businessId: string) => ["businessImpact", businessId] as const,
  // Under the ["business", id] prefix, so deleting the business (S-19)
  // removes these caches with one prefix removal.
  members: (businessId: string) =>
    ["business", businessId, "members"] as const,
  invitations: (businessId: string) =>
    ["business", businessId, "invitations"] as const,
  // User-level: the invitations addressed to the signed-in user (S-24).
  myInvitations: () => ["myInvitations"] as const,
};

// S-37: the dashboard's own reads beyond dashboard_summary — the trend
// chart's per-day aggregation and the recent-activity feed. `all` is
// the shared prefix, so any mutation that changes money (a transaction
// or a customer) refetches every dashboard surface with one call.
export const dashboardKeys = {
  all: (businessId: string) => [...scope(businessId), "dashboard"] as const,
  daily: (businessId: string, days: number) =>
    [...dashboardKeys.all(businessId), "daily", days] as const,
  feed: (businessId: string) =>
    [...dashboardKeys.all(businessId), "feed"] as const,
  lastPayments: (businessId: string, ids: string[]) =>
    [...dashboardKeys.all(businessId), "lastPayments", [...ids].sort()] as const,
  phones: (businessId: string, ids: string[]) =>
    [...dashboardKeys.all(businessId), "phones", [...ids].sort()] as const,
};

// S-38: the CSV import page's read — the customers the preview matches
// against (archived included, so an archived match can be an error row).
export const importKeys = {
  customers: (businessId: string) =>
    [...scope(businessId), "import", "customers"] as const,
};

// S-51 (v3): the Recently deleted page — the deletion log listing, with
// an optional filter (e.g. "transaction" | "customer"). Under the
// business prefix so deleting the business clears it with one removal.
export const deletionLogKeys = {
  all: (businessId?: string) => [...scope(businessId), "deletion-log"],
  list: (businessId?: string, filter?: string) => [
    ...deletionLogKeys.all(businessId),
    "list",
    filter ?? "all",
  ],
  lastPurge: (businessId?: string) => [
    ...deletionLogKeys.all(businessId),
    "last-purge",
  ],
  dryRun: (businessId?: string, before?: string, scopeVal?: string) => [
    ...deletionLogKeys.all(businessId),
    "dry-run",
    before ?? "",
    scopeVal ?? "",
  ],
};
