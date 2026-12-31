import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Outlet, Route, Routes, useLocation } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { renderApp } from "@/test/app-render";
import { expectNoSeriousViolations } from "@/test/a11y";
import { Topbar } from "@/components/layout/Topbar";
import { DashboardPage } from "@/features/dashboard/pages/DashboardPage";
import { TransactionsPage } from "@/features/transactions/pages/TransactionsPage";
import {
  closeTransactionSheet as closeSheet,
  getTransactionSheetState,
} from "@/features/transactions/sheetStore";
import { formatDate, formatMoney } from "@/lib/format";
import { paths, routePatterns, transactionsPath } from "@/lib/paths";
import type { Memberships } from "@/features/business/api";
import type { DashboardSummary } from "@/features/transactions/api";
import type {
  ActivityFeedItem,
  DailyActivityRow,
} from "@/features/dashboard/api";

const businessApi = vi.hoisted(() => ({
  getMemberships: vi.fn(),
  getBusiness: vi.fn(),
}));
const dashboardApi = vi.hoisted(() => ({
  getDailyActivity: vi.fn(),
  getActivityFeed: vi.fn(),
}));
const customersApi = vi.hoisted(() => ({
  listCustomers: vi.fn(),
  queryCustomers: vi.fn(),
  createCustomer: vi.fn(),
  getCustomer: vi.fn(),
  updateCustomer: vi.fn(),
  setCustomerArchived: vi.fn(),
  deleteCustomerPermanently: vi.fn(),
  countCustomerTransactions: vi.fn(),
}));
const transactionsApi = vi.hoisted(() => ({
  createTransaction: vi.fn(),
  getAllCustomerBalances: vi.fn(async () => ({})),
  queryTransactions: vi.fn(),
  transactionRollup: vi.fn(),
  getCustomerBalance: vi.fn(async () => 0),
  getCustomerLedger: vi.fn(async () => []),
  getDashboardSummary: vi.fn(),
  getTransactionById: vi.fn(),
  restoreTransaction: vi.fn(async () => {}),
  updateTransaction: vi.fn(),
  voidTransaction: vi.fn(async () => {}),
}));

// The fake server: dashboard_summary's parsed output (the page's only
// read) plus the transactions-page pieces the Today click-through
// needs (its totals footer comes from the same-shaped rollup row).
interface RollupTotalsRow {
  period_start: string | null;
  entries: number;
  total_charged: number;
  total_paid: number;
  net: number;
}

const server = vi.hoisted(() => ({
  summary: {
    total_receivable: 9000,
    total_credit: 1200,
    open_accounts: 4,
    today_count: 3,
    today_net: 1500,
    customer_count: 12,
    top_debtors: [] as DashboardSummary["top_debtors"],
  } as DashboardSummary,
  rows: [] as unknown[],
  total: 0,
  totals: null as RollupTotalsRow | null,
  daily: [] as DailyActivityRow[],
  feed: [] as ActivityFeedItem[],
}));

vi.mock("@/features/business/api", () => ({
  getMemberships: businessApi.getMemberships,
  getBusiness: businessApi.getBusiness,
}));
vi.mock("@/features/customers/api", () => ({
  listCustomers: customersApi.listCustomers,
  queryCustomers: customersApi.queryCustomers,
  createCustomer: customersApi.createCustomer,
  getCustomer: customersApi.getCustomer,
  updateCustomer: customersApi.updateCustomer,
  setCustomerArchived: customersApi.setCustomerArchived,
  deleteCustomerPermanently: customersApi.deleteCustomerPermanently,
  countCustomerTransactions: customersApi.countCustomerTransactions,
}));
vi.mock("@/features/transactions/api", () => ({
  createTransaction: transactionsApi.createTransaction,
  currentTimeZone: () => "UTC",
  deleteTransaction: vi.fn(),
  getAllCustomerBalances: transactionsApi.getAllCustomerBalances,
  queryTransactions: transactionsApi.queryTransactions,
  transactionRollup: transactionsApi.transactionRollup,
  getCustomerBalance: transactionsApi.getCustomerBalance,
  getCustomerLedger: transactionsApi.getCustomerLedger,
  getDashboardSummary: transactionsApi.getDashboardSummary,
  getTransactionById: transactionsApi.getTransactionById,
  restoreTransaction: transactionsApi.restoreTransaction,
  updateTransaction: transactionsApi.updateTransaction,
  voidTransaction: transactionsApi.voidTransaction,
}));
vi.mock("@/features/dashboard/api", () => ({
  getDailyActivity: dashboardApi.getDailyActivity,
  getActivityFeed: dashboardApi.getActivityFeed,
  getCustomerPhones: vi.fn(async (ids: string[]) => Object.fromEntries(ids.map((id) => [id, "9876543210"]))),
  getLastPayments: vi.fn(async (ids: string[]) => Object.fromEntries(ids.map((id) => [id, null]))),
}));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const session = {
  user: { email: "ollie@example.com" },
} as unknown as Session;

function membershipsFor(role: "owner" | "editor" | "viewer"): Memberships {
  return {
    businesses: [
      {
        id: "b1",
        name: "Bahi Khata",
        businessType: null,
        ownerId: "u1",
        ownerName: "Ollie Owner",
        ownerEmail: "ollie@example.com",
        role,
        isOwner: role === "owner",
      },
    ],
    invitations: [],
  };
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="url">{location.search}</div>;
}

/** The LeaderRow (role=listitem) that carries this label. */
function listRow(label: string): HTMLElement {
  return screen.getByText(label).closest('[role="listitem"]') as HTMLElement;
}

function TopbarStub() {
  return (
    <>
      <Topbar
        title="Bahi Khata"
        collapsed={false}
        // L-05: the shell hides the bar's copy on the Dashboard, where
        // the PageHeader owns the one primary Add transaction. The stub
        // mirrors that so "exactly one" is what these tests observe.
        showAddTransaction={false}
        onToggleSidebar={() => {}}
        onOpenMenu={() => {}}
      />
      <LocationProbe />
      <Outlet />
    </>
  );
}

function renderPage(route = paths.business("b1")) {
  return renderApp(
    <Routes>
      <Route path={routePatterns.business} element={<TopbarStub />}>
        <Route index element={<DashboardPage />} />
        {/* The Today card's landing spot — the click-through test
            renders the real page to prove identical count and net. */}
        <Route path="transactions" element={<TransactionsPage />} />
      </Route>
    </Routes>,
    { session, route },
  );
}

beforeEach(() => {
  closeSheet();

  server.summary = {
    total_receivable: 9000,
    total_credit: 1200,
    open_accounts: 4,
    today_count: 3,
    today_net: 1500,
    customer_count: 12,
    top_debtors: [
      { id: "c1", name: "Asha Verma", balance: 5000 },
      { id: "c9", name: "Rahim Traders", balance: 4000 },
    ],
  };
  server.rows = [];
  server.total = 0;
  server.totals = null;
  server.daily = [
    { activity_date: "2026-10-09", charges: 0, payments: 0 },
    { activity_date: "2026-10-10", charges: 2400, payments: 0 },
    { activity_date: "2026-10-11", charges: 0, payments: 600 },
    { activity_date: "2026-10-12", charges: 0, payments: 0 },
  ];
  server.feed = [
    {
      id: "t1",
      type: "payment",
      amount: 500,
      note: "On account",
      occurred_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      customer_id: "c1",
      customer_name: "Asha Verma",
      creator_name: "Eli",
    },
    {
      id: "t2",
      type: "charge",
      amount: 1500,
      note: null,
      occurred_at: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
      customer_id: "c9",
      customer_name: "Rahim Traders",
      creator_name: null,
    },
  ];

  businessApi.getMemberships.mockImplementation(async () =>
    membershipsFor("owner"),
  );
  businessApi.getBusiness.mockImplementation(async (id: string) => ({
    id,
    name: "Sharma General Store",
  }));
  transactionsApi.getDashboardSummary.mockImplementation(
    async () => server.summary,
  );
  transactionsApi.queryTransactions.mockImplementation(async () => ({
    rows: server.rows,
    total: server.total,
  }));
  transactionsApi.transactionRollup.mockImplementation(
    async (_bid: string, params: { granularity?: string | null }) => {
      if (params?.granularity) return [];
      return server.totals ? [server.totals] : [];
    },
  );
  dashboardApi.getDailyActivity.mockImplementation(async () => server.daily);
  dashboardApi.getActivityFeed.mockImplementation(async () => server.feed);
});

describe("L-06 dashboard as a ledger page", () => {
  it("Where you stand reads dashboard_summary in one scoped call; the stat tiles are gone", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Where you stand" }),
    ).toBeTruthy();
    expect(transactionsApi.getDashboardSummary).toHaveBeenCalledWith("b1");
    expect(transactionsApi.getDashboardSummary).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Welcome, ollie")).toBeTruthy();

    // The two balances as leader rows, receivable and credit coloured.
    const owed = listRow("Owed to you");
    expect(within(owed).getByText("4 open accounts")).toBeTruthy();
    expect(within(owed).getByText("₹9,000.00").className).toContain(
      "text-receivable",
    );
    const owe = listRow("You owe");
    expect(within(owe).getByText("₹1,200.00").className).toContain(
      "text-credit",
    );

    // The net position, under the single and double rule.
    const net = listRow("Net position");
    expect(within(net).getByText("₹7,800.00")).toBeTruthy();

    // Today's line, straight from the summary.
    expect(screen.getByText(/Today: 3 entries, net/)).toBeTruthy();

    // F-16: the four stat tiles (and their clipping text-4xl) are gone.
    expect(screen.queryByText("Total owes you")).toBeNull();
    expect(screen.queryByText("Total you owe")).toBeNull();
    expect(screen.queryByText("Open accounts")).toBeNull();
    expect(screen.queryByText("Today's activity")).toBeNull();
  });

  it("the WhatsApp reminder names the business in the URL", async () => {
    renderPage();

    await waitFor(() => {
      const link = screen.getAllByRole("link", { name: /whatsapp/i })[0]!;
      const text = new URL(link.getAttribute("href")!).searchParams.get("text");
      expect(text).toContain("from Sharma General Store");
    });
    expect(businessApi.getBusiness).toHaveBeenCalledWith("b1");
  });

  it("every KPI total equals the manual sum of the seed data (voided excluded)", async () => {
    // The seed ledger. dashboard_summary's rules: voided entries never
    // count, archived customers never count (none in this seed),
    // balance = charges - payments.
    const seed: Array<{
      customer: string;
      type: "charge" | "payment";
      amount: number;
      status: string;
    }> = [
      { customer: "Asha Verma", type: "charge", amount: 6000, status: "active" },
      { customer: "Asha Verma", type: "charge", amount: 3000, status: "active" },
      {
        customer: "Rahim Traders",
        type: "payment",
        amount: 1200,
        status: "active",
      },
      { customer: "Karim Store", type: "charge", amount: 500, status: "voided" },
    ];

    const balances = new Map<string, number>();
    for (const entry of seed) {
      if (entry.status === "voided") continue;
      const current = balances.get(entry.customer) ?? 0;
      balances.set(
        entry.customer,
        current + (entry.type === "charge" ? entry.amount : -entry.amount),
      );
    }
    const receivable = [...balances.values()]
      .filter((balance) => balance > 0)
      .reduce((sum, balance) => sum + balance, 0);
    const credit = [...balances.values()]
      .filter((balance) => balance < 0)
      .reduce((sum, balance) => sum + Math.abs(balance), 0);
    const openAccounts = [...balances.values()].filter(
      (balance) => balance !== 0,
    ).length;

    server.summary = {
      total_receivable: receivable,
      total_credit: credit,
      open_accounts: openAccounts,
      today_count: 0,
      today_net: 0,
      customer_count: 3,
      top_debtors: [],
    };
    renderPage();

    expect(await screen.findByRole("heading", { name: "Where you stand" })).toBeTruthy();
    expect(screen.getByText(formatMoney(receivable))).toBeTruthy();
    expect(screen.getByText(formatMoney(credit))).toBeTruthy();
    expect(screen.getByText(`${openAccounts} open accounts`)).toBeTruthy();
    // The voided charge is nowhere in any figure.
    expect(screen.queryByText(formatMoney(9500))).toBeNull();
  });

  it("who to chase: up to 5, monogram, and a link to detail and all debtors", async () => {
    server.summary.top_debtors = Array.from({ length: 9 }, (_, index) => {
      const rank = 9 - index;
      return { id: `d${rank}`, name: `Debtor ${rank}`, balance: rank * 1000 };
    });
    renderPage();

    const list = await screen.findByRole("list", {
      name: "Who to chase",
    });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(5); // capped at 5
    const topLink = within(items[0]!).getByRole("link", { name: "Debtor 9" });
    expect(topLink.getAttribute("href")).toBe(
      paths.customerDetail("b1", "d9"),
    );
    expect(within(items[0]!).getByText("₹9,000.00")).toBeTruthy();
    expect(await within(items[0]!).findByText("no payments yet")).toBeTruthy();
    // The decorative monogram rides along.
    expect(items[0]!.querySelector("span.rounded-sm")).not.toBeNull();
    // The ninth debtor never renders.
    expect(screen.queryByText("Debtor 1")).toBeNull();
    expect(screen.queryByText("Debtor 4")).toBeNull();

    // Link under list
    const seeAll = screen.getByRole("link", { name: /see all customers who owe/i });
    expect(seeAll.getAttribute("href")).toBe(`${paths.customers("b1")}?status=owes&sort=balance-desc`);
  });

  it("Who to chase shows each debtor's name and link", async () => {
    server.summary = {
      ...server.summary,
      total_receivable: 309188.56,
      top_debtors: [{ id: "c9", name: "Rahim Traders", balance: 237439 }],
    };
    renderPage();

    const list = await screen.findByRole("list", {
      name: "Who to chase",
    });
    const item = within(list).getAllByRole("listitem")[0]!;
    expect(
      within(item).getByRole("link", { name: "Rahim Traders" }).getAttribute("href"),
    ).toBe(paths.customerDetail("b1", "c9"));
  });

  it("nobody owes anything: the calm All settled state", async () => {
    server.summary.top_debtors = [];
    renderPage();

    expect(
      await screen.findByText("All settled — no outstanding balances."),
    ).toBeTruthy();
  });

  it("Today still opens Transactions filtered to today with identical count and net", async () => {
    server.totals = {
      period_start: null,
      entries: 3,
      total_charged: 1800,
      total_paid: 300,
      net: 1500,
    };
    renderPage();

    const todayLink = await screen.findByRole("link", {
      name: "Open today",
    });
    expect(todayLink.getAttribute("href")).toBe(
      transactionsPath("b1", { range: "today" }),
    );
    // The dashboard's own figures, before navigation.
    expect(screen.getByText(/Today: 3 entries, net/)).toBeTruthy();
    expect(
      within(screen.getByText(/Today: 3 entries, net/)).getByText(
        "₹1,500.00",
      ),
    ).toBeTruthy();

    await userEvent.click(todayLink);

    // Landed on Transactions filtered to today...
    expect(await screen.findByText("Range: Today")).toBeTruthy();
    expect(screen.getByTestId("url").textContent).toContain("range=today");
    // ...with identical count and net in the totals footer.
    const region = await screen.findByRole("region", {
      name: "Totals for the current filter",
    });
    expect(within(region).getByText(/3 entries/)).toBeTruthy();
    expect(within(region).getByText("₹1,500.00")).toBeTruthy();
  });

  it("owner: Add transaction opens the shared sheet, Add customer the dialog", async () => {
    renderPage();

    await userEvent.click(
      await screen.findByRole("button", { name: "Add transaction" }),
    );
    expect(getTransactionSheetState()).toMatchObject({
      open: true,
      mode: "add",
    });
    closeSheet();

    // The sheet has just closed (its modal aria-hidden lingers a beat).
    await userEvent.click(
      await screen.findByRole("button", { name: "Add customer" }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("button", { name: "Add customer" }),
    ).toBeTruthy();
  });

  it("One primary action: exactly one Add transaction, in the page header", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Where you stand" }),
    ).toBeTruthy();
    const buttons = screen.getAllByRole("button", {
      name: "Add transaction",
    });
    expect(buttons).toHaveLength(1);
    // It is not the top bar's copy — the bar is silent on the Dashboard.
    expect(
      within(screen.getByRole("banner")).queryByRole("button", {
        name: "Add transaction",
      }),
    ).toBeNull();
  });

  it("editor: quick actions work and first-run shows steps 1-2 but no invite", async () => {
    businessApi.getMemberships.mockImplementation(async () =>
      membershipsFor("editor"),
    );
    server.summary = { ...server.summary, customer_count: 0 };
    renderPage();

    expect(await screen.findByRole("button", { name: "Add customer" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Add transaction" }),
    ).toBeTruthy();

    // First-run: actionable steps 1 and 2, no invite step (Owner only).
    expect(screen.getByText("Add your first customer")).toBeTruthy();
    expect(screen.queryByText("Invite a teammate")).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Record your first transaction" }),
    );
    expect(getTransactionSheetState()).toMatchObject({
      open: true,
      mode: "add",
    });
    closeSheet();
  });

  it("viewer: no write action anywhere, guidance reads as plain text, numbers stay readable", async () => {
    businessApi.getMemberships.mockImplementation(async () =>
      membershipsFor("viewer"),
    );
    server.summary = { ...server.summary, customer_count: 0 };
    renderPage();

    expect(await screen.findByText("Owed to you")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Add customer" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Add transaction" }),
    ).toBeNull();

    expect(screen.getByText("Add your first customer")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Add your first customer" }),
    ).toBeNull();
    expect(screen.getByText("Record your first transaction")).toBeTruthy();
    expect(screen.queryByText("Invite a teammate")).toBeNull();

    expect(screen.getByText("₹9,000.00")).toBeTruthy();
  });

  it("owner first-run: the three steps, invite links to Members, step 1 opens the dialog", async () => {
    server.summary = { ...server.summary, customer_count: 0 };
    renderPage();

    expect(await screen.findByText("Add your first customer")).toBeTruthy();
    expect(screen.getByText("Record your first transaction")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Invite a teammate" }).getAttribute("href"),
    ).toBe(paths.members("b1"));

    await userEvent.click(
      screen.getByRole("button", { name: "Add your first customer" }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("button", { name: "Add customer" }),
    ).toBeTruthy();
  });

  it("a pending read shows the loading skeleton and no figures", async () => {
    transactionsApi.getDashboardSummary.mockImplementation(
      () => new Promise(() => {}),
    );
    renderPage();

    expect(screen.getByRole("status", { name: "Loading dashboard" })).toBeTruthy();
    expect(screen.queryByText("Where you stand")).toBeNull();
    expect(screen.queryByText("₹9,000.00")).toBeNull();
  });

  it("a failed read shows the error state and Try again re-reads", async () => {
    transactionsApi.getDashboardSummary.mockImplementation(async () => {
      throw new Error("Summary exploded");
    });
    renderPage();

    expect(await screen.findByText("Summary exploded")).toBeTruthy();
    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeTruthy();

    transactionsApi.getDashboardSummary.mockImplementation(
      async () => server.summary,
    );
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "Where you stand" }),
    ).toBeTruthy();
  });

  it("trend chart: server-aggregated days, text summary, hidden data table, selector re-reads", async () => {
    renderPage();

    expect(await screen.findByRole("heading", { name: "Activity" })).toBeTruthy();
    // Default window is 30 days (U-06), fetching 2 * 30 = 60 days
    expect(dashboardApi.getDailyActivity).toHaveBeenCalledWith("b1", 60);

    const chart = await screen.findByRole("region", {
      name: "Activity",
    });
    expect(chart.querySelector("svg")).not.toBeNull();

    // The equivalent, visually hidden data table
    const table = await screen.findByRole("table", {
      name: /Activity: charges and payments/,
    });
    expect(within(table).getAllByRole("row").length).toBeGreaterThan(0);

    // The range selector re-reads server-side per window (7 days -> 2 * 7 = 14)
    await userEvent.click(screen.getByRole("button", { name: "7 days" }));
    expect(dashboardApi.getDailyActivity).toHaveBeenCalledWith("b1", 14);
    expect(
      screen.getByRole("button", { name: "7 days" }).getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("trend chart: an all-zero window is a friendly empty state, no bare plot", async () => {
    server.daily = [
      { activity_date: "2026-10-09", charges: 0, payments: 0 },
      { activity_date: "2026-10-10", charges: 0, payments: 0 },
      { activity_date: "2026-10-11", charges: 0, payments: 0 },
      { activity_date: "2026-10-12", charges: 0, payments: 0 },
    ];
    renderPage();

    expect(
      await screen.findByText(
        "No charges or payments in this period",
      ),
    ).toBeTruthy();
    const chart = await screen.findByRole("region", {
      name: "Activity",
    });
    expect(chart.querySelector("svg")).toBeNull();
  });

  it("trend chart: a failed read shows the error state and Try again re-reads", async () => {
    dashboardApi.getDailyActivity.mockImplementation(async () => {
      throw new Error("Chart exploded");
    });
    renderPage();

    expect(await screen.findByText("Chart exploded")).toBeTruthy();

    dashboardApi.getDailyActivity.mockImplementation(async () => server.daily);
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    const chart = await screen.findByRole("region", { name: "Activity" });
    expect(within(chart).getAllByText("Charged").length).toBeGreaterThan(0);
  });

  it("day book: the last entries as a table, with links and the Former member fallback", async () => {
    renderPage();

    expect(await screen.findByRole("heading", { name: "Day book" })).toBeTruthy();
    expect(dashboardApi.getActivityFeed).toHaveBeenCalledWith("b1");

    const card = screen
      .getByRole("heading", { name: "Day book" })
      .closest('[data-slot="card"]')!;
    const table = within(card as HTMLElement).getByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(3); // header + two entries, newest first

    // The payment (2 hr ago) leads; its customer links to the detail
    // page and the note sits muted under the name.
    const paymentRow = rows.find((row) =>
      within(row).queryByText("Asha Verma"),
    )!;
    expect(
      within(paymentRow)
        .getByRole("link", { name: "Asha Verma" })
        .getAttribute("href"),
    ).toBe(paths.customerDetail("b1", "c1"));
    expect(within(paymentRow).getByText("On account")).toBeTruthy();
    expect(within(paymentRow).getByText(/by Eli/)).toBeTruthy();

    // A creator who has since left reads "Former member" (the S-25
    // contract the transactions list already uses).
    const chargeRow = rows.find((row) =>
      within(row).queryByText("Rahim Traders"),
    )!;
    expect(within(chargeRow).getByText(/by Former member/)).toBeTruthy();
    expect(
      within(chargeRow).getByRole("link", { name: "Rahim Traders" }),
    ).toBeTruthy();
  });

  it("day book columns: a charge in Charged, a payment in Paid, dates formatted", async () => {
    renderPage();

    await screen.findByRole("heading", { name: "Day book" });
    const card = screen
      .getByRole("heading", { name: "Day book" })
      .closest('[data-slot="card"]')!;
    const table = within(card as HTMLElement).getByRole("table");
    const rows = within(table).getAllByRole("row").slice(1); // data rows only

    const paymentCells = within(rows[0]!).getAllByRole("cell");
    expect(paymentCells).toHaveLength(4);
    expect(paymentCells[0]!.textContent).toBe(
      formatDate(server.feed[0]!.occurred_at),
    );
    expect(paymentCells[2]!.textContent).toBe(""); // nothing charged
    expect(within(paymentCells[3]!).getByText("₹500.00")).toBeTruthy();

    const chargeCells = within(rows[1]!).getAllByRole("cell");
    expect(within(chargeCells[2]!).getByText("₹1,500.00")).toBeTruthy();
    expect(chargeCells[3]!.textContent).toBe(""); // nothing paid
  });

  it("day book: a fresh business gets a friendly empty state", async () => {
    server.feed = [];
    renderPage();

    expect(
      await screen.findByText(
        "No activity yet — the entries you record will appear here.",
      ),
    ).toBeTruthy();
  });

  it("day book: a failed read offers retry", async () => {
    dashboardApi.getActivityFeed.mockImplementation(async () => {
      throw new Error("Feed exploded");
    });
    renderPage();

    expect(await screen.findByText("Feed exploded")).toBeTruthy();
    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeTruthy();
  });

  it("PositionSheet: singular forms and the net arithmetic", async () => {
    server.summary = {
      ...server.summary,
      total_receivable: 309188.56,
      total_credit: 3202.33,
      open_accounts: 1,
      today_count: 1,
      top_debtors: [],
    };
    renderPage();

    await screen.findByRole("heading", { name: "Where you stand" });
    const owed = listRow("Owed to you");
    expect(within(owed).getByText("₹3,09,188.56").className).toContain(
      "text-receivable",
    );
    expect(within(owed).getByText("1 open account")).toBeTruthy();
    expect(screen.queryByText("1 open accounts")).toBeNull();

    const owe = listRow("You owe");
    expect(within(owe).getByText("₹3,202.33").className).toContain(
      "text-credit",
    );

    const net = listRow("Net position");
    expect(within(net).getByText("₹3,05,986.23")).toBeTruthy();

    expect(screen.getByText(/Today: 1 entry, net/)).toBeTruthy();
    expect(screen.queryByText(/Today: 1 entries/)).toBeNull();
  });

  it("trend chart fills: receivable and credit bars, swatches in the summary", async () => {
    renderPage();

    const chart = await screen.findByRole("region", {
      name: "Activity",
    });
    await waitFor(() => {
      expect(
        chart.querySelector('path[fill="var(--receivable)"]'),
      ).not.toBeNull();
    });
    expect(chart.querySelector('path[fill="var(--credit)"]')).not.toBeNull();

    // Summary tiles show swatches for Charged and Paid
    expect(chart.querySelector(".bg-receivable")).not.toBeNull();
    expect(chart.querySelector(".bg-credit")).not.toBeNull();
  });
});

describe("L-06 axe in every dashboard state", () => {
  it("data state", async () => {
    const { container } = renderPage();

    await screen.findByRole("heading", { name: "Where you stand" });
    await expectNoSeriousViolations(container);
  });

  it("loading state", async () => {
    transactionsApi.getDashboardSummary.mockImplementation(
      () => new Promise(() => {}),
    );
    const { container } = renderPage();

    expect(
      screen.getByRole("status", { name: "Loading dashboard" }),
    ).toBeTruthy();
    await expectNoSeriousViolations(container);
  });

  it("error state", async () => {
    transactionsApi.getDashboardSummary.mockImplementation(async () => {
      throw new Error("Summary exploded");
    });
    const { container } = renderPage();

    await screen.findByText("Summary exploded");
    await expectNoSeriousViolations(container);
  });

  it("first-run state", async () => {
    server.summary = { ...server.summary, customer_count: 0 };
    const { container } = renderPage();

    await screen.findByText("Getting started");
    await expectNoSeriousViolations(container);
  });
});
