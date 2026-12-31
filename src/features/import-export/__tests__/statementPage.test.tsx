import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { renderApp } from "@/test/app-render";
import { paths, routePatterns } from "@/lib/paths";
import { StatementPage } from "@/features/import-export/pages/StatementPage";

// S-39 — the printable statement: business name, customer, a period
// selector, the ledger with the server's running balance and the
// closing balance. Every member may open and print it.

const businessApi = vi.hoisted(() => ({ getBusiness: vi.fn() }));
const customersApi = vi.hoisted(() => ({ getCustomer: vi.fn() }));
const transactionsApi = vi.hoisted(() => ({ getCustomerLedger: vi.fn() }));

vi.mock("@/features/business/api", () => businessApi);
vi.mock("@/features/customers/api", () => customersApi);
vi.mock("@/features/transactions/api", () => transactionsApi);
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const server = vi.hoisted(() => ({
  ledger: [] as Array<Record<string, unknown>>,
}));

const session = {
  user: { email: "asha@example.com" },
} as unknown as Session;

// Newest first, as customer_ledger returns it.
function ledgerFixture() {
  return [
    {
      id: "t3",
      occurred_at: "2024-03-01T10:00:00.000Z",
      type: "charge",
      amount: 200,
      note: "",
      status: "voided",
      balance_after: 1000,
    },
    {
      id: "t2",
      occurred_at: "2024-02-01T10:00:00.000Z",
      type: "payment",
      amount: 500,
      note: "bKash",
      status: "active",
      balance_after: 1000,
    },
    {
      id: "t1",
      occurred_at: "2024-01-15T10:00:00.000Z",
      type: "charge",
      amount: 1500,
      note: "Milk",
      status: "active",
      balance_after: 1500,
    },
  ];
}

/** The summary line carrying a label. */
function summary(label: string) {
  return screen.getByText(label).closest('[role="listitem"]');
}

/** The amount on a summary line. */
function amountOf(label: string) {
  return summary(label)?.lastElementChild?.textContent;
}

function closing() {
  return amountOf("Closing balance");
}

function setDate(label: "From" | "To", value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

/** The table's rows without the header row. */
function bodyRows() {
  return screen.getAllByRole("row").slice(1);
}

function renderPage() {
  return renderApp(
    <Routes>
      <Route path={routePatterns.statement} element={<StatementPage />} />
    </Routes>,
    { session, route: paths.statement("b1", "c1") },
  );
}

beforeEach(() => {
  server.ledger = ledgerFixture();
  businessApi.getBusiness.mockImplementation(async () => ({
    id: "b1",
    name: "Rahim Traders",
  }));
  customersApi.getCustomer.mockImplementation(async () => ({
    id: "c1",
    name: "Asha Verma",
    phone: "01711 111111",
  }));
  transactionsApi.getCustomerLedger.mockImplementation(
    async () => server.ledger,
  );
});

describe("StatementPage (S-39)", () => {
  it("shows the business, the customer, the running ledger and the closing balance", async () => {
    renderPage();

    expect(await screen.findByText("Rahim Traders")).toBeTruthy();
    expect(screen.getByText("Asha Verma")).toBeTruthy();
    expect(screen.getByText(/01711 111111/)).toBeTruthy();

    // Every entry with its server-computed running balance (the first
    // entry's amount and its balance are both 1,500).
    expect(screen.getAllByText("₹1,500.00").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("₹1,000.00").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Milk")).toBeTruthy();
    expect(screen.getByText("bKash")).toBeTruthy();

    // A voided entry is marked in words, not by colour alone.
    expect(bodyRows()[2]?.textContent).toContain("Voided");

    // Closing balance = the last entry's running balance.
    expect(screen.getByText("Closing balance")).toBeTruthy();
  });

  it("filters by period and recomputes the closing balance", async () => {
    renderPage();
    await screen.findByText("Rahim Traders");

    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2024-02-01" },
    });

    // The January charge is out of the period.
    expect(screen.queryByText("Milk")).toBeNull();
    expect(screen.getByText("bKash")).toBeTruthy();
    // Closing balance still the last visible entry's running balance.
    expect(screen.getByText("Closing balance")).toBeTruthy();
  });

  it("says so when the period has no entries, keeping a closing balance", async () => {
    renderPage();
    await screen.findByText("Rahim Traders");

    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2030-01-01" },
    });

    expect(screen.getByText("No entries in this period.")).toBeTruthy();
    expect(screen.getByText("Closing balance")).toBeTruthy();
  });

  it("reads like a ledger with totals that leave voided entries out (R7-R9)", async () => {
    renderPage();
    await screen.findByText("Rahim Traders");

    expect(
      screen.getAllByRole("columnheader").map((cell) => cell.textContent),
    ).toEqual(["Date", "Details", "Charged", "Paid", "Balance"]);
    expect(screen.getByText(/^Prepared on /)).toBeTruthy();
    expect(amountOf("Total charged")).toBe("₹1,500.00");
    expect(amountOf("Total paid")).toBe("₹500.00");
    expect(closing()).toBe("₹1,000.00");
    expect(summary("Closing balance")?.textContent).toContain("Amount due");
    expect(screen.queryByText("Opening balance")).toBeNull();
    expect(screen.queryByText(/Owes you/)).toBeNull();

    setDate("From", "2024-02-01");
    expect(amountOf("Opening balance")).toBe("₹1,500.00");
    expect(amountOf("Total charged")).toBe("₹0.00");
    expect(amountOf("Total paid")).toBe("₹500.00");
    expect(closing()).toBe("₹1,000.00");
  });

  it("words a customer in credit without a minus sign (R9)", async () => {
    server.ledger = [
      {
        id: "p",
        occurred_at: "2024-01-15T10:00:00.000Z",
        type: "payment",
        amount: 300,
        note: "",
        status: "active",
        balance_after: -300,
      },
    ];
    renderPage();
    await screen.findByText("Rahim Traders");

    expect(closing()).toBe("₹300.00");
    expect(summary("Closing balance")?.textContent).toContain("Advance with us");

    setDate("From", "2024-02-01");
    expect(amountOf("Opening balance")).toBe("₹300.00");
    expect(summary("Opening balance")?.textContent).toContain("Advance with us");
  });

  it("puts each amount in its column and strikes a voided one", async () => {
    renderPage();
    await screen.findByText("Rahim Traders");

    const [charge, payment, voided] = bodyRows().map((row) => [
      ...row.querySelectorAll("td"),
    ]);
    const textsAfterDate = (cells: Element[] = []) =>
      cells.slice(1).map((cell) => cell.textContent);
    expect(textsAfterDate(charge)).toEqual(["Milk", "₹1,500.00", "", "₹1,500.00"]);
    expect(textsAfterDate(payment)).toEqual(["bKash", "", "₹500.00", "₹1,000.00"]);
    expect(voided?.[2]?.querySelector("span")?.classList).toContain("line-through");
  });

  it("keeps opening, totals and closing consistent for a reversed period", async () => {
    renderPage();
    await screen.findByText("Rahim Traders");

    setDate("From", "2024-03-01");
    setDate("To", "2024-01-31");
    expect(amountOf("Opening balance")).toBe("₹1,500.00");
    expect(amountOf("Total charged")).toBe("₹0.00");
    expect(amountOf("Total paid")).toBe("₹0.00");
    expect(closing()).toBe("₹1,500.00");
  });

  it("closes at the newest entry and prints oldest first", async () => {
    renderPage();
    await screen.findByText("Rahim Traders");

    expect(closing()).toBe("₹1,000.00");
    expect(bodyRows()[0]?.textContent).toContain("Milk");
  });

  it("carries the earlier balance into a period with no entries", async () => {
    renderPage();
    await screen.findByText("Rahim Traders");

    setDate("From", "2030-01-01");
    expect(closing()).toBe("₹1,000.00");

    setDate("From", "2024-01-20");
    setDate("To", "2024-01-31");
    expect(screen.getByText("No entries in this period.")).toBeTruthy();
    expect(closing()).toBe("₹1,500.00");
  });

  it("closes at zero when the period ends before the first entry", async () => {
    renderPage();
    await screen.findByText("Rahim Traders");

    setDate("To", "2023-12-31");
    expect(closing()).toBe("₹0.00");
  });

  it("reverses the server's order for entries at the same instant", async () => {
    const entry = {
      occurred_at: "2024-01-15T10:00:00.000Z",
      type: "charge",
      amount: 100,
      status: "active",
    };
    server.ledger = [
      { ...entry, id: "b", note: "second", balance_after: 200 },
      { ...entry, id: "a", note: "first", balance_after: 100 },
    ];
    renderPage();
    await screen.findByText("Rahim Traders");

    expect(bodyRows()[0]?.textContent).toContain("first");
    expect(bodyRows()[1]?.textContent).toContain("second");
    expect(closing()).toBe("₹200.00");
  });

  it("leaves the closing balance alone for a voided newest entry", async () => {
    renderPage();
    await screen.findByText("Rahim Traders");
    expect(closing()).toBe("₹1,000.00");

    setDate("From", "2024-02-01");
    expect(closing()).toBe("₹1,000.00");
  });

  it("closes at zero when every entry is voided", async () => {
    server.ledger = ledgerFixture().map((row) => ({
      ...row,
      status: "voided",
      balance_after: null,
    }));
    renderPage();
    await screen.findByText("Rahim Traders");

    expect(closing()).toBe("₹0.00");
  });

  it("closes an empty ledger at zero", async () => {
    server.ledger = [];
    renderPage();
    await screen.findByText("Rahim Traders");

    expect(closing()).toBe("₹0.00");
    expect(summary("Closing balance")?.textContent).toContain("Nothing due");
  });

  it("prints via the browser", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    renderPage();
    await screen.findByText("Rahim Traders");

    await userEvent.click(screen.getByRole("button", { name: /Print/ }));
    expect(print).toHaveBeenCalledTimes(1);
    print.mockRestore();
  });

  it("surfaces a load failure with a working retry", async () => {
    transactionsApi.getCustomerLedger.mockImplementationOnce(async () => {
      throw new Error("connection lost");
    });
    renderPage();

    expect(
      await screen.findByText("The statement could not be loaded."),
    ).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Rahim Traders")).toBeTruthy();
  });
});
