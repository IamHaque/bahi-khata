import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { renderApp } from "@/test/app-render";
import { expectNoSeriousViolations } from "@/test/a11y";
import { __setMatchMedia } from "@/test/setup";
import { CustomersPage } from "@/features/customers/pages/CustomersPage";
import { AppError } from "@/lib/AppError";
import { formatDate, formatMoney, formatRelative } from "@/lib/format";
import { paths, routePatterns } from "@/lib/paths";
import type { Memberships } from "@/features/business/api";
import type {
  CustomerListResult,
  CustomerListRow,
} from "@/features/customers/api";

const businessApi = vi.hoisted(() => ({
  getMemberships: vi.fn(),
}));
const customersApi = vi.hoisted(() => ({
  listCustomers: vi.fn(),
  queryCustomers: vi.fn(),
  createCustomer: vi.fn(),
  getCustomer: vi.fn(),
  updateCustomer: vi.fn(),
}));
const transactionsApi = vi.hoisted(() => ({
  getAllCustomerBalances: vi.fn(async () => ({})),
}));
// S-39: the export writer is asserted, not performed.
const importExportApi = vi.hoisted(() => ({
  exportCustomersCsv: vi.fn(),
  exportTransactionsCsv: vi.fn(),
  downloadBusinessBackup: vi.fn(),
}));

vi.mock("@/features/import-export/exports", () => importExportApi);
vi.mock("@/features/business/api", () => ({
  getMemberships: businessApi.getMemberships,
}));
vi.mock("@/features/customers/api", () => ({
  listCustomers: customersApi.listCustomers,
  queryCustomers: customersApi.queryCustomers,
  createCustomer: customersApi.createCustomer,
  getCustomer: customersApi.getCustomer,
  updateCustomer: customersApi.updateCustomer,
}));
// The page's hooks import the transactions api surface through
// useAllCustomerBalances.
vi.mock("@/features/transactions/api", () => ({
  createTransaction: vi.fn(),
  getAllCustomerBalances: transactionsApi.getAllCustomerBalances,
  queryTransactions: vi.fn(async () => ({ rows: [], total: 0 })),
  transactionRollup: vi.fn(async () => []),
  getCustomerBalance: vi.fn(async () => 0),
  getDashboardSummary: vi.fn(),
  getTransactionById: vi.fn(),
  getCustomerLedger: vi.fn(async () => []),
  updateTransaction: vi.fn(),
  restoreTransaction: vi.fn(),
  voidTransaction: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const session = {
  user: { email: "asha@example.com" },
} as unknown as Session;

function membershipsFor(role: "owner" | "viewer"): Memberships {
  return {
    businesses: [
      {
        id: "b1",
        name: "Bahi Khata",
        businessType: null,
        ownerId: "u1",
        ownerName: "Asha Verma",
        ownerEmail: "asha@example.com",
        role,
        isOwner: role === "owner",
      },
    ],
    invitations: [],
  };
}

function listRow(overrides: Partial<CustomerListRow>): CustomerListRow {
  return {
    id: "c1",
    name: "Asha",
    phone: "01711 111111",
    email: null,
    address: null,
    alternate_contact_name: null,
    alternate_contact_phone: null,
    tags: null,
    notes: null,
    created_at: "2026-01-05T00:00:00+00:00",
    updated_at: "2026-01-05T00:00:00+00:00",
    balance: 0,
    last_activity: null,
    ...overrides,
  };
}

const threeCustomers: CustomerListRow[] = [
  listRow({ id: "c1", name: "Asha", balance: 500, last_activity: "2026-02-01T10:00:00+00:00" }),
  listRow({
    id: "c2",
    name: "Rahim",
    phone: "01712 222222",
    balance: -200,
    created_at: "2026-01-10T00:00:00+00:00",
  }),
  listRow({
    id: "c3",
    name: "Chand",
    phone: null,
    tags: ["retail"],
    created_at: "2026-01-15T00:00:00+00:00",
    last_activity: "2026-01-20T00:00:00+00:00",
  }),
];

function result(rows = threeCustomers, total = 3): CustomerListResult {
  return { items: rows, total, allTotal: 3 };
}

function LocationProbe() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <span data-testid="location">{location.pathname}</span>
      <span data-testid="search">{location.search}</span>
      <button type="button" onClick={() => navigate(-1)}>
        Go back
      </button>
    </>
  );
}

function renderPage(route = paths.customers("b1")) {
  return renderApp(
    <>
      <LocationProbe />
      <Routes>
        <Route path={routePatterns.customers} element={<CustomersPage />} />
        <Route
          path={`${routePatterns.customers}/:customerId`}
          element={<div>customer detail</div>}
        />
      </Routes>
    </>,
    { session, route },
  );
}

async function findRowScope(customerName: string) {
  const cell = await screen.findByText(customerName);
  const row = cell.closest("tr");
  if (!row) throw new Error(`no table row for ${customerName}`);
  return within(row);
}

beforeEach(() => {
  businessApi.getMemberships.mockImplementation(async () =>
    membershipsFor("owner"),
  );
  customersApi.queryCustomers.mockImplementation(async () => result());
  transactionsApi.getAllCustomerBalances.mockImplementation(async () => ({
    c1: 500,
    c2: -200,
    c3: 0,
  }));
});

describe("S-28 customers list", () => {
  it.each([["25", 25], ["10", 10], ["invalid", 10]] as const)("restores pageSize=%s from a shared URL", async (raw, expected) => {
    renderPage(`${paths.customers("b1")}?pageSize=${raw}`);
    await screen.findByText("Asha");
    expect(customersApi.queryCustomers).toHaveBeenCalledWith("b1", expect.objectContaining({ pageSize: expected }));
    await waitFor(() => expect(screen.getByTestId("search").textContent).toBe(expected === 10 ? "" : "?pageSize=25"));
  });

  it("saves changed page sizes in the URL, drops the default, and resets the page", async () => {
    customersApi.queryCustomers.mockResolvedValue(result(threeCustomers, 60));
    renderPage(`${paths.customers("b1")}?pageSize=25&page=2`);
    await screen.findByText("Asha");
    await userEvent.click(screen.getByLabelText("Rows per page"));
    await userEvent.click(await screen.findByRole("option", { name: "50" }));
    await waitFor(() => expect(screen.getByTestId("search").textContent).toBe("?pageSize=50"));
    await userEvent.click(screen.getByLabelText("Rows per page"));
    await userEvent.click(await screen.findByRole("option", { name: "10" }));
    await waitFor(() => expect(screen.getByTestId("search").textContent).toBe(""));
  });
  it("the chase destination requests only customers who owe", async () => {
    customersApi.queryCustomers.mockImplementation(async (_businessId: string, params: { status?: string }) => {
      const items = params.status === "owes" ? threeCustomers.filter((row) => row.balance > 0) : threeCustomers;
      return result(items, items.length);
    });
    renderPage(`${paths.customers("b1")}?status=owes&sort=balance-desc`);
    expect(await screen.findByText("Asha")).toBeTruthy();
    expect(screen.queryByText("Rahim")).toBeNull();
    expect(screen.queryByText("Chand")).toBeNull();
    expect(customersApi.queryCustomers).toHaveBeenCalledWith("b1", expect.objectContaining({ status: "owes", sort: "balance", dir: "desc" }));
  });
  it("renders the shared table with a monogram, the phone beneath the name, the tone balance and the dates", async () => {
    renderPage();

    expect(
      await screen.findByRole("columnheader", { name: "Customer" }),
    ).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Phone" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Balance" })).toBeTruthy();
    expect(
      screen.getByRole("columnheader", { name: "Last activity" }),
    ).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Added" })).toBeTruthy();

    const asha = await findRowScope("Asha");
    // The customer cell: a square monogram, the name, the phone beneath.
    const nameCell = asha.getByText("Asha").closest("td")!;
    const monogram = nameCell.querySelector('[aria-hidden="true"]');
    expect(monogram?.textContent).toBe("A");
    expect(monogram?.className).toContain("size-8");
    expect(within(nameCell).getByText("01711 111111")).toBeTruthy();
    // The balance in its tone colour, with the words beneath it.
    expect(asha.getByText(formatMoney(500)).className).toContain(
      "text-receivable",
    );
    expect(asha.getByText("owes you")).toBeTruthy();
    // Last activity reads as relative time, Added as the date.
    expect(
      asha.getByText(formatRelative(threeCustomers[0]!.last_activity!)),
    ).toBeTruthy();
    expect(asha.getByText(formatDate(threeCustomers[0]!.created_at))).toBeTruthy();

    const rahim = await findRowScope("Rahim");
    expect(rahim.getByText(formatMoney(200)).className).toContain("text-credit");
    expect(rahim.getByText("you owe")).toBeTruthy();
    // No transactions yet → an em dash, not a date.
    expect(rahim.getByText("—")).toBeTruthy();

    const chand = await findRowScope("Chand");
    expect(chand.getByText("retail")).toBeTruthy();
    expect(chand.getByText("—")).toBeTruthy();
  });

  it("shows the position sheet totals above the table", async () => {
    renderPage();
    const summary = within(
      await screen.findByRole("region", { name: "Customer summary" }),
    );

    // Wait for the data — the sheet shows — while loading.
    await waitFor(() => summary.getByText("Customers 3"));
    await waitFor(() => summary.getByText(formatMoney(500)));
    await waitFor(() => summary.getByText(formatMoney(200)));
    // Two leader rows in the one sheet.
    expect(summary.getAllByRole("listitem")).toHaveLength(2);
    summary.getByText("Owes you");
    summary.getByText("You owe");
  });

  it("restores search, filter, sort and page from the URL", async () => {
    renderPage(
      "/b/b1/customers?q=ash&status=owes&sort=balance-desc&page=2",
    );

    await waitFor(() =>
      expect(customersApi.queryCustomers).toHaveBeenCalledWith("b1", {
        search: "ash",
        status: "owes",
        sort: "balance",
        dir: "desc",
        page: 2,
        pageSize: 10,
      }),
    );
    // Loaded rows, not the loading skeleton (whose headers carry no
    // sort affordance).
    await screen.findByText("Asha");

    expect(
      (screen.getByLabelText("Search customers by name or phone") as HTMLInputElement)
        .value,
    ).toBe("ash");
    expect(
      screen.getByRole("button", { name: "Owes you" }).getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen
        .getByRole("columnheader", { name: "Balance" })
        .getAttribute("aria-sort"),
    ).toBe("descending");
  });

  it("sends a debounced search to the server and updates the URL", async () => {
    renderPage();
    await screen.findByText("Asha");
    expect(customersApi.queryCustomers).toHaveBeenCalledWith(
      "b1",
      expect.objectContaining({ search: "" }),
    );
    // L-08: the placeholder reads in full (it used to be cut off at
    // "Search by name or phon").
    expect(
      (
        screen.getByLabelText(
          "Search customers by name or phone",
        ) as HTMLInputElement
      ).placeholder,
    ).toBe("Search name or phone");

    await userEvent.type(
      screen.getByLabelText("Search customers by name or phone"),
      "rah",
    );

    await waitFor(() =>
      expect(screen.getByTestId("search").textContent).toBe("?q=rah"),
    );
    await waitFor(() =>
      expect(customersApi.queryCustomers).toHaveBeenCalledWith(
        "b1",
        expect.objectContaining({ search: "rah" }),
      ),
    );

    // Clearing restores the unfiltered list.
    await userEvent.clear(
      screen.getByLabelText("Search customers by name or phone"),
    );
    await waitFor(() =>
      expect(screen.getByTestId("search").textContent).toBe(""),
    );
  });

  it("filters, sorts and pages through the URL, and back restores the view", async () => {
    renderPage();
    // Loaded data: loading headers are not yet interactive.
    await screen.findByText("Asha");

    // Balance filter — pushed so the back button can undo it, page reset.
    await userEvent.click(screen.getByRole("button", { name: "Owes you" }));
    await waitFor(() =>
      expect(screen.getByTestId("search").textContent).toBe("?status=owes"),
    );
    await waitFor(() =>
      expect(customersApi.queryCustomers).toHaveBeenCalledWith(
        "b1",
        expect.objectContaining({ status: "owes", page: 1 }),
      ),
    );

    // Sort by clicking the Balance header (first click: low to high).
    await userEvent.click(screen.getByRole("columnheader", { name: "Balance" }));
    await waitFor(() =>
      expect(screen.getByTestId("search").textContent).toBe(
        "?status=owes&sort=balance-asc",
      ),
    );
    await waitFor(() =>
      expect(customersApi.queryCustomers).toHaveBeenCalledWith(
        "b1",
        expect.objectContaining({ sort: "balance", dir: "asc" }),
      ),
    );

    // Back undoes the sort, back again undoes the filter.
    await userEvent.click(screen.getByRole("button", { name: "Go back" }));
    await waitFor(() =>
      expect(screen.getByTestId("search").textContent).toBe("?status=owes"),
    );
    await userEvent.click(screen.getByRole("button", { name: "Go back" }));
    await waitFor(() =>
      expect(screen.getByTestId("search").textContent).toBe(""),
    );
  });

  it("resolves Recently added through the URL and pages to the server", async () => {
    customersApi.queryCustomers.mockImplementation(async () =>
      result(threeCustomers, 12),
    );
    renderPage("/b/b1/customers?sort=created-desc");

    await waitFor(() =>
      expect(customersApi.queryCustomers).toHaveBeenCalledWith(
        "b1",
        expect.objectContaining({ sort: "created", dir: "desc", page: 1 }),
      ),
    );

    // Next page goes to the server with the same view.
    await userEvent.click(await screen.findByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(screen.getByTestId("search").textContent).toBe(
        "?sort=created-desc&page=2",
      ),
    );
    await waitFor(() =>
      expect(customersApi.queryCustomers).toHaveBeenCalledWith(
        "b1",
        expect.objectContaining({ page: 2 }),
      ),
    );
  });

  it("opens the customer detail from a row", async () => {
    renderPage();
    const asha = await findRowScope("Asha");

    await userEvent.click(asha.getByText("Asha"));
    expect(screen.getByTestId("location").textContent).toBe(
      paths.customerDetail("b1", "c1"),
    );
  });

  it("offers Edit, Add transaction, Archive and Delete to an Owner", async () => {
    renderPage();
    const asha = await findRowScope("Asha");

    // v3.2 U-02/U-03: first two non-destructive actions render inline as IconButtons
    expect(asha.getByRole("button", { name: "Edit" })).toBeTruthy();
    expect(asha.getByRole("button", { name: "Add transaction" })).toBeTruthy();

    await userEvent.click(
      asha.getByRole("button", { name: "Actions for Asha" }),
    );
    const menu = await screen.findByRole("menu");
    const labels = within(menu)
      .getAllByRole("menuitem")
      .map((item) => item.textContent);
    // Archive and Delete sit in the More actions menu
    expect(labels).toEqual([
      "Archive",
      "Delete",
    ]);

    expect(
      (within(menu).getByRole("menuitem", { name: "Archive" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);

    // Edit opens the form dialog with this row's customer loaded.
    await userEvent.click(asha.getByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "Edit Customer" }),
    ).toBeTruthy();
    expect(
      (within(dialog).getByLabelText("Name") as HTMLInputElement).value,
    ).toBe("Asha");
  });

  it("navigates to the detail page from the customer link", async () => {
    renderPage();
    const rahim = await findRowScope("Rahim");

    await userEvent.click(rahim.getByRole("link", { name: "Rahim" }));

    expect(screen.getByTestId("location").textContent).toBe(
      paths.customerDetail("b1", "c2"),
    );
  });

  it("asks before a bulk delete without promising permanence or a time limit", async () => {
    renderPage();
    await userEvent.click(
      await screen.findByRole("checkbox", { name: "Select Asha" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Delete (1)" }));

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "Delete 1 customer?" }),
    ).toBeTruthy();
    expect(
      within(dialog).getByText(
        "They go to Recently deleted. You can restore them from there.",
      ),
    ).toBeTruthy();
    expect(dialog.textContent).not.toMatch(/permanently|30 days/);
  });

  it("gives a Viewer no write actions and hides the create actions", async () => {
    businessApi.getMemberships.mockImplementation(async () =>
      membershipsFor("viewer"),
    );
    renderPage();
    const asha = await findRowScope("Asha");

    // v3.2 U-02: Viewers see no action column at all
    expect(asha.queryByRole("button", { name: "Actions for Asha" })).toBeNull();

    expect(screen.queryByRole("button", { name: "Add customer" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Import CSV" })).toBeNull();
  });

  it("shows an empty state that invites the first customer", async () => {
    customersApi.queryCustomers.mockImplementation(async () => ({
      items: [],
      total: 0,
      allTotal: 0,
    }));
    renderPage();

    expect(await screen.findByText("No customers yet")).toBeTruthy();
    // Invitation text for everyone (also the Viewer's copy)…
    expect(screen.getByText("Add your first customer to get started.")).toBeTruthy();
    // …but the action only for those who may add. Distinct from the
    // header's "Add customer" so the intent matches the row it leaves.
    const addButton = await screen.findByRole("button", {
      name: "Add your first customer",
    });
    await userEvent.click(addButton);
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "Add Customer" }),
    ).toBeTruthy();
  });

  it("explains when all customers are archived and opens the archived view", async () => {
    customersApi.queryCustomers.mockImplementation(async (_businessId: string, params: { status?: string }) => ({
      items: params.status === "archived" ? [listRow({ name: "Archived customer", archived_at: "2026-01-01" })] : [],
      total: params.status === "archived" ? 1 : 0, allTotal: 0,
    }));
    const { container } = renderPage();
    expect(await screen.findByText("All your customers are archived")).toBeTruthy();
    expect(screen.queryByText("No customers yet")).toBeNull();
    expect(customersApi.queryCustomers).toHaveBeenCalledWith("b1", { status: "archived", pageSize: 1 });
    expect(screen.getAllByRole("button", { name: "Add customer" })).toHaveLength(2);
    await expectNoSeriousViolations(container);
    await userEvent.click(screen.getByRole("button", { name: "Show archived" }));
    expect(await screen.findByText("Archived customer")).toBeTruthy();
    expect(screen.getByTestId("search").textContent).toContain("status=archived");
  });

  it("retries a failed archive probe before claiming the business is empty", async () => {
    let archiveAttempts = 0;
    customersApi.queryCustomers.mockImplementation(async (_businessId: string, params: { status?: string }) => {
      if (params.status === "archived" && archiveAttempts++ === 0) throw new AppError("network", "Archive probe failed");
      return { items: [], total: 0, allTotal: 0 };
    });
    const { container } = renderPage();
    expect(await screen.findByText("Archive probe failed")).toBeTruthy();
    expect(screen.queryByText("No customers yet")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("No customers yet")).toBeTruthy();
    await expectNoSeriousViolations(container);
    expect(archiveAttempts).toBe(2);
  });

  it("keeps the empty state text-only for a Viewer", async () => {
    businessApi.getMemberships.mockImplementation(async () =>
      membershipsFor("viewer"),
    );
    customersApi.queryCustomers.mockImplementation(async () => ({
      items: [],
      total: 0,
      allTotal: 0,
    }));
    renderPage();

    expect(await screen.findByText("No customers yet")).toBeTruthy();
    expect(screen.getByText("Add your first customer to get started.")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Add your first customer" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Add customer" })).toBeNull();
  });

  it("shows a distinct no-results state with Clear filters", async () => {
    customersApi.queryCustomers.mockImplementation(async () => ({
      items: [],
      total: 0,
      allTotal: 3,
    }));
    renderPage("/b/b1/customers?q=zzz");

    expect(await screen.findByText("No customers match")).toBeTruthy();
    // Not the "no customers" empty state.
    expect(screen.queryByText("No customers yet")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: /Clear filters/ }));
    await waitFor(() =>
      expect(screen.getByTestId("search").textContent).toBe(""),
    );
    await waitFor(() =>
      expect(customersApi.queryCustomers).toHaveBeenCalledWith(
        "b1",
        expect.objectContaining({ search: "" }),
      ),
    );
  });

  it("recovers from a failed load with Try again", async () => {
    customersApi.queryCustomers.mockImplementationOnce(async () => {
      throw new AppError("network", "Could not reach the server.");
    });
    renderPage();

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByText("Could not reach the server.")).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("columnheader", { name: "Customer" })).toBeTruthy();
  });
});

describe("S-39 export CSV on the customers list", () => {
  it("exports exactly what the current URL filters match", async () => {
    renderPage("/b/b1/customers?q=rahim&status=owes");

    await userEvent.click(
      await screen.findByRole("button", { name: "Export CSV" }),
    );

    expect(importExportApi.exportCustomersCsv).toHaveBeenCalledTimes(1);
    const [businessId, filters, onProgress] =
      importExportApi.exportCustomersCsv.mock.calls[0]!;
    expect(businessId).toBe("b1");
    // The filters from the URL — not just the visible page's rows.
    expect(filters).toEqual({
      search: "rahim",
      status: "owes",
      sort: "name",
      dir: "asc",
    });
    expect(typeof onProgress).toBe("function");
  });

  it("a Viewer sees Export CSV too — exporting is everyone's right", async () => {
    businessApi.getMemberships.mockImplementation(async () =>
      membershipsFor("viewer"),
    );

    renderPage();

    expect(
      await screen.findByRole("button", { name: "Export CSV" }),
    ).toBeTruthy();
    // The write actions stay gated.
    expect(
      screen.queryByRole("button", { name: /Import CSV/ }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: /Add customer/ }),
    ).toBeNull();
  });
});

describe("L-08 scanning the list", () => {
  it("mobile balances say who owes whom, including settled", async () => {
    __setMatchMedia(true);
    try {
      renderPage();
      await screen.findByText("Asha");
      for (const [name, amount, words] of [["Asha", 500, "owes you"], ["Rahim", 200, "you owe"], ["Chand", 0, "Settled"]] as const) {
        const card = screen.getByText(name).closest('[role="listitem"]') as HTMLElement;
        expect(within(card).getByText(words)).toBeTruthy();
        expect(within(card).getByRole("group", { name: `${words}: ${formatMoney(amount)}` })).toBeTruthy();
      }
    } finally {
      __setMatchMedia(false);
    }
  });
  it("shows only Last activity when it and Added fall on the same calendar day", async () => {
    customersApi.queryCustomers.mockImplementation(async () =>
      result(
        [
          listRow({
            id: "c9",
            name: "SameDay",
            created_at: "2026-03-05T14:00:00+00:00",
            last_activity: "2026-03-05T12:00:00+00:00",
          }),
        ],
        1,
      ),
    );
    renderPage();

    const row = await findRowScope("SameDay");
    // The day appears once — Last activity's; the Added cell is empty
    // (a second copy would make getByText throw).
    row.getByText(formatRelative("2026-03-05T12:00:00+00:00"));
  });

  it("under 768 px each customer is a LeaderRow card, not a table row", async () => {
    __setMatchMedia(true);
    try {
      renderPage();

      const name = await screen.findByText("Asha");
      expect(screen.queryByRole("table")).toBeNull();
      const item = name.closest('[role="listitem"]');
      expect(item).toBeTruthy();
      const scope = within(item as HTMLElement);
      // Monogram leading, name, phone beneath, the tone amount.
      expect(scope.getByText("01711 111111")).toBeTruthy();
      expect(scope.getByText(formatMoney(500)).className).toContain(
        "text-receivable",
      );
      // The row's actions stay reachable beside it…
      screen.getByRole("button", { name: "Actions for Asha" });
      // …and tapping the card opens the detail page.
      await userEvent.click(name);
      expect(screen.getByTestId("location").textContent).toBe(
        paths.customerDetail("b1", "c1"),
      );
    } finally {
      __setMatchMedia(false);
    }
  });
});
