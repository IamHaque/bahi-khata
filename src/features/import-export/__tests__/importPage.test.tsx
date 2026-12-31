import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { onlineManager, QueryClient } from "@tanstack/react-query";
import { AppError } from "@/lib/AppError";
import { customerKeys, transactionKeys } from "@/lib/queryKeys";
import { renderApp } from "@/test/app-render";
import { paths, routePatterns } from "@/lib/paths";
import { ImportPage } from "@/features/import-export/pages/ImportPage";
import type { Memberships } from "@/features/business/api";
import type { RecordedEntry } from "@/features/import-export/matchImport";
import type { ImportPlan } from "@/features/import-export/api";

// S-38 — the four-step CSV import: whole-file validation before
// anything is written, per-customer preview, invalid rows with number
// and reason, archived matches as errors, partial import as an explicit
// choice, one atomic RPC, and the viewer's access message.

const importApi = vi.hoisted(() => ({
  getImportCustomers: vi.fn(),
  importHistory: vi.fn(),
  getRecordedEntries: vi.fn(),
  getLastImport: vi.fn(),
}));
const businessApi = vi.hoisted(() => ({ getMemberships: vi.fn() }));
const transactionsApi = vi.hoisted(() => ({
  getAllCustomerBalances: vi.fn(),
}));

vi.mock("@/features/import-export/api", () => importApi);
vi.mock("@/features/business/api", () => businessApi);
vi.mock("@/features/transactions/api", () => transactionsApi);
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const server = vi.hoisted(() => ({
  customers: [] as Array<{
    id: string;
    name: string;
    phone: string | null;
    archived_at: string | null;
  }>,
  balances: {} as Record<string, number>,
  result: { customers_created: 1, transactions_created: 2, transactions_updated: 0 },
  importError: null as Error | null,
  recorded: [] as RecordedEntry[],
}));

const session = {
  user: { email: "ollie@example.com" },
} as unknown as Session;

const HEADER = "customer_name,customer_phone,type,amount,date,note";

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

function renderPage(role: "owner" | "editor" | "viewer" = "owner") {
  businessApi.getMemberships.mockImplementation(async () =>
    membershipsFor(role),
  );
  return renderApp(
    <Routes>
      <Route
        path={routePatterns.importCustomers}
        element={<ImportPage />}
      />
    </Routes>,
    { session, route: paths.importCustomers("b1") },
  );
}

// The AuthProvider gates the page behind its session check — wait for
// the upload input rather than assuming the page mounted synchronously.
async function fileInput(): Promise<HTMLInputElement> {
  return (await screen.findByLabelText(
    /Choose a CSV file/,
  )) as HTMLInputElement;
}

async function uploadLines(lines: string[], name = "history.csv") {
  await userEvent.upload(
    await fileInput(),
    new File([lines.join("\n")], name, { type: "text/csv" }),
  );
}

beforeEach(() => {
  server.customers = [
    {
      id: "c1",
      name: "Asha Verma",
      phone: "01711 111111",
      archived_at: null,
    },
    {
      id: "c2",
      name: "Bo Archer",
      phone: null,
      archived_at: "2026-01-01T00:00:00Z",
    },
  ];
  server.balances = { c1: 5000 };
  server.result = { customers_created: 1, transactions_created: 2, transactions_updated: 0 };
  server.importError = null;
  server.recorded = [];
  vi.clearAllMocks();

  importApi.getRecordedEntries.mockImplementation(async () => server.recorded);
  importApi.getLastImport.mockImplementation(async () => null);
  importApi.getImportCustomers.mockImplementation(async () => server.customers);
  importApi.importHistory.mockImplementation(async () => {
    if (server.importError) throw server.importError;
    return server.result;
  });
  transactionsApi.getAllCustomerBalances.mockImplementation(
    async () => server.balances,
  );
});

describe("ImportPage (S-38)", () => {
  it("offers a downloadable template with the expected headers", async () => {
    const createObjectURL = vi.fn((blob: Blob) => {
      void blob;
      return "blob:test";
    });
    const revokeObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;

    renderPage();
    await userEvent.click(
      await screen.findByRole("button", { name: "Download template" }),
    );

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const blob = createObjectURL.mock.calls[0]![0];
    expect((await blob.text()).split("\n")[0]).toBe(HEADER);
    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
  });

  it("rejects files over 5 MB before parsing any rows", async () => {
    renderPage();
    const big = new File(["x"], "big.csv", { type: "text/csv" });
    Object.defineProperty(big, "size", { value: 6 * 1024 * 1024 });

    await userEvent.upload(await fileInput(), big);

    expect(
      await screen.findByText(/File is too large\. The limit is 5 MB/),
    ).toBeTruthy();
    // The file is never parsed and nothing is written.
    expect(importApi.importHistory).not.toHaveBeenCalled();
    expect(screen.queryByText("Per-customer summary")).toBeNull();
  });

  it("rejects files over 10,000 rows before parsing any rows", async () => {
    renderPage();
    const rows = new Array(10_001).fill("Asha,017,charge,100,2024-01-01,");

    await uploadLines([HEADER, ...rows]);

    expect(
      await screen.findByText(/File has too many rows\. The limit is/),
    ).toBeTruthy();
    // The file is never parsed and nothing is written.
    expect(importApi.importHistory).not.toHaveBeenCalled();
  });

  it("previews the file, then imports it in one scoped call (Owner)", async () => {
    renderPage();

    await uploadLines([
      HEADER,
      "Asha Verma,01711 111111,charge,1500,2024-01-15,Milk January",
      "Asha Verma,01711 111111,payment,500,2024-01-20,bKash",
      "New Person,018,charge,300,2024-02-01,",
    ]);

    // The whole file is validated before anything is written.
    expect(importApi.importHistory).not.toHaveBeenCalled();
    expect(
      await screen.findByText(
        "history.csv: 3 rows read. 3 will be added for 2 customers.",
      ),
    ).toBeTruthy();

    // Per-customer summary: de-duplicated by name plus phone (Asha's two
    // rows = one group of 2), resulting balance = current + the file's
    // delta for the existing customer, the delta for the new one.
    const summary = screen.getByRole("table", {
      name: "Per-customer summary",
    });
    expect(within(summary).getByText("Asha Verma")).toBeTruthy();
    expect(within(summary).getByText("₹6,000.00")).toBeTruthy(); // 5000 + 1000
    expect(within(summary).getByText("Existing")).toBeTruthy();
    expect(within(summary).getByText("New Person")).toBeTruthy();
    expect(within(summary).getByText("₹300.00")).toBeTruthy();
    expect(within(summary).getByText("New")).toBeTruthy();

    // The commit is one explicit choice with the count in its label.
    await userEvent.click(
      screen.getByRole("button", { name: "Import 3 transactions" }),
    );

    expect(importApi.importHistory).toHaveBeenCalledTimes(1);
    const [businessId, plan] = importApi.importHistory.mock.calls[0]! as [
      string,
      {
        customers: Array<{ name: string; phone: string }>;
        transactions: Array<Record<string, unknown>>;
      },
    ];
    expect(businessId).toBe("b1");
    // Only the NEW customer is sent; matches resolve server-side.
    expect(plan.customers).toEqual([{ name: "New Person", phone: "018" }]);
    expect(plan.transactions).toHaveLength(3);
    // Historical dates and notes preserved as-is.
    expect(plan.transactions[0]).toEqual({
      customer_name: "Asha Verma",
      customer_phone: "01711 111111",
      type: "charge",
      amount: 1500,
      occurred_at: new Date(2024, 0, 15).toISOString(),
      note: "Milk January",
    });

    // Done reports the RPC's own counts.
    expect(await screen.findByText("Import complete")).toBeTruthy();
    expect(screen.getByText("Imported 2 transactions.")).toBeTruthy();
    expect(screen.getByText("Created 1 new customers.")).toBeTruthy();
  });

  it("lists invalid rows with number and reason; partial import is an explicit choice", async () => {
    renderPage();

    await uploadLines([
      HEADER,
      "Asha Verma,01711 111111,charge,1500,2024-01-15,",
      ",017,charge,100,2024-01-01,", // row 3: no name
      "Rahim,,transfer,50,2024-01-02,", // row 4: bad type
    ]);

    expect(
      await screen.findByText(
        "history.csv: 3 rows read. 1 will be added for 1 customer.",
      ),
    ).toBeTruthy();

    const errors = screen.getByRole("table", { name: "Rows with errors" });
    const errorRows = within(errors).getAllByRole("row");
    expect(errorRows).toHaveLength(3); // header + the two bad rows
    expect(within(errors).getByText("3")).toBeTruthy();
    expect(
      within(errors).getByText("Customer name is required"),
    ).toBeTruthy();
    expect(within(errors).getByText("4")).toBeTruthy();
    expect(within(errors).getByText(/Invalid type "transfer"/)).toBeTruthy();

    // The choice says how many valid rows would go in.
    await userEvent.click(
      screen.getByRole("button", { name: "Import 1 transaction" }),
    );
    const [, plan] = importApi.importHistory.mock.calls[0]! as [
      string,
      { customers: unknown[]; transactions: unknown[] },
    ];
    expect(plan.transactions).toHaveLength(1);
    expect(plan.customers).toEqual([]); // Asha already exists

    // Partial import is reported as partial success.
    expect(await screen.findByText("Partial import complete")).toBeTruthy();
    expect(
      screen.getByText("2 row(s) were skipped due to errors."),
    ).toBeTruthy();
  });

  it("reports a row matching an archived customer with the pinned reason", async () => {
    renderPage();

    await uploadLines([
      HEADER,
      "Bo Archer,,charge,100,2024-01-01,",
      "Asha Verma,01711 111111,charge,100,2024-01-02,",
    ]);

    const errors = await screen.findByRole("table", {
      name: "Rows with errors",
    });
    expect(
      within(errors).getByText("Customer is archived. Restore them first."),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "history.csv: 2 rows read. 1 will be added for 1 customer.",
      ),
    ).toBeTruthy();
    expect(importApi.importHistory).not.toHaveBeenCalled();
  });

  it("offers no import when every row is invalid", async () => {
    renderPage();

    await uploadLines([HEADER, "Rahim,,transfer,50,2024-01-02,"]);

    expect(
      await screen.findByText(
        "Nothing to import — fix the rows above and upload the file again.",
      ),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /Import \d+ transaction/ }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Choose another file" }),
    ).toBeTruthy();
  });

  it("a failed import rolls everything back and the retry can succeed", async () => {
    renderPage();
    server.importError = new AppError(
      "unknown",
      "Customer is archived. Restore them first.",
      { answered: true },
    );

    await uploadLines([
      HEADER,
      "Asha Verma,01711 111111,charge,100,2024-01-02,",
    ]);
    await userEvent.click(
      await screen.findByRole("button", { name: "Import 1 transaction" }),
    );

    expect(
      await screen.findByText(
        /Customer is archived\. Restore them first\. — nothing was imported; the whole file was rolled back\./,
      ),
    ).toBeTruthy();

    server.importError = null;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Import complete")).toBeTruthy();
  });

  it("refuses the preview when the business's customers cannot be read", async () => {
    renderPage();
    importApi.getImportCustomers.mockImplementation(async () => {
      throw new Error("connection lost");
    });

    await uploadLines([
      HEADER,
      "Asha Verma,01711 111111,charge,100,2024-01-02,",
    ]);

    expect(
      await screen.findByText(
        "Could not read this business's current records. Check the connection and try the file again.",
      ),
    ).toBeTruthy();
    expect(importApi.importHistory).not.toHaveBeenCalled();
  });

  it("shows only the access message for a viewer", async () => {
    renderPage("viewer");

    expect(
      await screen.findByText("Import needs Editor or Owner access"),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Download template" }),
    ).toBeNull();
    expect(document.getElementById("import-file")).toBeNull();
    expect(screen.queryByText("Choose a CSV file")).toBeNull();
  });

  it("lets an Editor through the same flow", async () => {
    renderPage("editor");

    expect(
      await screen.findByRole("button", { name: "Download template" }),
    ).toBeTruthy();
    expect(
      screen.queryByText("Import needs Editor or Owner access"),
    ).toBeNull();

    await uploadLines([
      HEADER,
      "Asha Verma,01711 111111,charge,100,2024-01-02,",
    ]);
    expect(
      await screen.findByText(
        "history.csv: 1 row read. 1 will be added for 1 customer.",
      ),
    ).toBeTruthy();
  });

  it("the Done step starts another file from scratch", async () => {
    renderPage();

    await uploadLines([
      HEADER,
      "Asha Verma,01711 111111,charge,100,2024-01-02,",
    ]);
    await userEvent.click(
      await screen.findByRole("button", { name: "Import 1 transaction" }),
    );
    expect(await screen.findByText("Import complete")).toBeTruthy();

    await userEvent.click(
      screen.getByRole("button", { name: "Import another file" }),
    );
    expect(await screen.findByText("Choose a CSV file")).toBeTruthy();
  });

  it("shows the four counts and the all-or-nothing sentence (L-11)", async () => {
    renderPage();

    await uploadLines([
      HEADER,
      "Asha Verma,01711 111111,charge,1500,2024-01-15,",
      ",017,charge,100,2024-01-01,", // row 3: no name
    ]);

    // The review step leads with the four counts…
    expect(await screen.findByText("To be added")).toBeTruthy();
    expect(countOf("Already recorded")).toBe("0");
    expect(countOf("Looks changed")).toBe("0");
    expect(countOf("Problems")).toBe("1");
    // …and the sentence that explains the all-or-nothing commit.
    expect(
      screen.getByText(
        "Nothing is saved until you click Import. It is all-or-nothing.",
      ),
    ).toBeTruthy();
  });
});

const iso = (day: number) => new Date(2024, 0, day).toISOString();

const entry = (over: Partial<RecordedEntry> = {}): RecordedEntry => ({
  id: "t1",
  customer_id: "c1",
  type: "charge",
  amount: 1500,
  occurred_at: iso(15),
  note: "Milk",
  status: "active",
  source: "import",
  ...over,
});

const ASHA = "Asha Verma,01711 111111";
const MILK = `${ASHA},charge,1500,2024-01-15,Milk`;
const BKASH = `${ASHA},payment,500,2024-01-20,bKash`;
const BREAD = `${ASHA},charge,250,2024-01-25,Bread`;
const THREE = [HEADER, MILK, BKASH, BREAD];
const THREE_RECORDED = [
  entry(),
  entry({ id: "t2", type: "payment", amount: 500, occurred_at: iso(20), note: "bKash" }),
  entry({ id: "t3", amount: 250, occurred_at: iso(25), note: "Bread" }),
];
const NOTHING_NEW =
  "Nothing new to import. Every row is already recorded or skipped.";

/** The number under one of the summary card's labels. */
function countOf(label: string) {
  return screen.getByText(label, { selector: "dt" }).nextElementSibling
    ?.textContent;
}

const importButton = () =>
  screen.getByRole("button", { name: /^Import \d+ transactions?$/ });

describe("ImportPage review step (R7)", () => {
  it("offers nothing for an unchanged file", async () => {
    server.recorded = THREE_RECORDED;
    renderPage();
    await uploadLines(THREE);

    expect(await screen.findByText(NOTHING_NEW)).toBeTruthy();
    expect(screen.getByText("Already recorded (3)")).toBeTruthy();
    expect(
      screen.getByText("These are in your ledger and will not be added again."),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Import \d/ })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Choose another file" }),
    ).toBeTruthy();
    expect(screen.queryByText("Per-customer summary")).toBeNull();
    expect(screen.queryByText(/Looks changed \(/)).toBeNull();
    expect(screen.queryByText("Voided")).toBeNull();
    expect(importApi.getRecordedEntries).toHaveBeenCalledWith(
      "b1",
      expect.objectContaining({ start: iso(15), end: iso(26) }),
    );
  });

  it("makes the user choose for a changed row, then sends exactly that row", async () => {
    server.recorded = [entry()];
    renderPage();
    await uploadLines([HEADER, `${ASHA},charge,1600,2024-01-15,Milk`]);

    expect(await screen.findByText("Looks changed (1)")).toBeTruthy();
    expect(screen.getByText("₹1,500.00")).toBeTruthy();
    expect(screen.getByText("₹1,600.00")).toBeTruthy();
    expect(screen.getByText("Amount changed")).toBeTruthy();
    const choice = screen.getByRole("group", { name: "Row 2: what to do" });
    const add = within(choice).getByRole("button", { name: "Add as new" });
    const skip = within(choice).getByRole("button", { name: "Skip" });
    expect(add.getAttribute("aria-pressed")).toBe("false");
    expect(skip.getAttribute("aria-pressed")).toBe("false");
    expect(importButton()).toHaveProperty("disabled", true);
    expect(
      document.getElementById(importButton().getAttribute("aria-describedby")!)
        ?.textContent,
    ).toBe("Choose Update, Add as new or Skip for 1 changed row first.");

    await userEvent.click(skip);
    expect(screen.getByText(NOTHING_NEW)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Import \d/ })).toBeNull();

    await userEvent.click(add);
    // Pressing the pressed choice again keeps it.
    await userEvent.click(add);
    expect(add.getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByText(NOTHING_NEW)).toBeNull();
    expect(importButton().textContent).toBe("Import 1 transaction");
    expect(importButton()).toHaveProperty("disabled", false);
    await userEvent.click(importButton());

    const [, plan] = importApi.importHistory.mock.calls[0]! as [
      string,
      { customers: unknown[]; transactions: unknown[] },
    ];
    expect(plan.customers).toEqual([]);
    expect(plan.transactions).toEqual([
      {
        customer_name: "Asha Verma",
        customer_phone: "01711 111111",
        type: "charge",
        amount: 1600,
        occurred_at: iso(15),
        note: "Milk",
      },
    ]);
  });

  // One more row than a page holds.
  async function uploadChanged() {
    const numbers = Array.from({ length: 101 }, (_, i) => i);
    server.recorded = numbers.map((i) =>
      entry({ id: `t${i}`, amount: i + 1001, note: `n${i}` }),
    );
    renderPage();
    await uploadLines([
      HEADER,
      ...numbers.map((i) => `${ASHA},charge,${i + 1},2024-01-15,n${i}`),
    ]);
    expect(await screen.findByText("Looks changed (101)")).toBeTruthy();
  }
  const shown = () =>
    document.querySelectorAll('[aria-label$="what to do"]').length;

  it("shows 100 changed rows at a time, then the rest", async () => {
    await uploadChanged();

    expect(shown()).toBe(100);
    await userEvent.click(screen.getByText("Show more"));
    expect(shown()).toBe(101);
  });

  it("applies a group choice to the rows not shown too", async () => {
    await uploadChanged();
    expect(shown()).toBe(100);

    await userEvent.click(screen.getByText("Add all as new"));
    expect(screen.getByText("Import 101 transactions")).toBeTruthy();

    await userEvent.click(screen.getByText("Skip all"));
    expect(screen.getByText(NOTHING_NEW)).toBeTruthy();
  });

  it("marks a row close to two entries as unclear", async () => {
    server.recorded = [entry(), entry({ id: "t2", amount: 1550 })];
    renderPage();
    await uploadLines([HEADER, `${ASHA},charge,1600,2024-01-15,Milk`]);

    expect(await screen.findByText("Unclear")).toBeTruthy();
    expect(
      screen.getByText("2 recorded entries are close to this row"),
    ).toBeTruthy();
    expect(screen.getByText("₹1,500.00")).toBeTruthy();
    expect(screen.getByText("₹1,550.00")).toBeTruthy();
  });

  it("marks two rows close to one entry as unclear", async () => {
    server.recorded = [entry()];
    renderPage();
    await uploadLines([
      HEADER,
      `${ASHA},charge,1600,2024-01-15,Milk`,
      `${ASHA},charge,1700,2024-01-15,Milk`,
    ]);

    expect(await screen.findAllByText("Unclear")).toHaveLength(2);
    expect(
      screen.getAllByText("1 recorded entry is close to this row"),
    ).toHaveLength(2);
  });

  it("badges voided matches and lists recorded entries the file lacks", async () => {
    server.recorded = [
      entry({ status: "voided" }),
      entry({ id: "t9", type: "payment", amount: 75, occurred_at: iso(15), note: null }),
    ];
    renderPage();
    await uploadLines([HEADER, MILK]);

    expect(await screen.findByText("Already recorded (1)")).toBeTruthy();
    expect(screen.getByText("Voided")).toBeTruthy();
    expect(
      screen.getByText(
        "Voided entries stay voided. An import never brings them back.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText("In your ledger but not in this file (1)"),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "These came from an earlier import and fall inside this file's dates. Nothing will happen to them. If one is wrong, void it in the customer's ledger.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("₹75.00")).toBeTruthy();
    expect(screen.getByText("No note")).toBeTruthy();
  });

  it("warns about a same-named customer and still imports", async () => {
    renderPage();
    await uploadLines([HEADER, "Asha Verma,01999999999,charge,10,2024-01-05,"]);

    expect(
      await screen.findByText("Possible duplicate customers (1)"),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Asha Verma will be added as a new customer, but Asha Verma (01711 111111) has the same name. To use the existing customer, make the name and phone match in your file and choose it again.",
      ),
    ).toBeTruthy();
    await userEvent.click(importButton());
    expect(await screen.findByText("Import complete")).toBeTruthy();
  });

  it("marks an archived duplicate that has no phone", async () => {
    renderPage();
    await uploadLines([HEADER, "Bo Archer,018,charge,10,2024-01-05,"]);

    expect(
      await screen.findByText(
        /but Bo Archer \(archived\) \(no phone\) has the same name\./,
      ),
    ).toBeTruthy();
  });

  it("summarises with plain counts, the date range and the compared dates", async () => {
    server.recorded = THREE_RECORDED;
    renderPage();
    await uploadLines([...THREE, `${ASHA},charge,9,05/01/2024,day first`]);

    expect(
      await screen.findByText(
        "Dates in this file: 5 Jan 2024 to 25 Jan 2024. Dates such as 05/01/2024 are read day first: 5 January 2024.",
      ),
    ).toBeTruthy();
    expect(countOf("To be added")).toBe("1");
    expect(countOf("Already recorded")).toBe("3");
    expect(screen.queryByText("₹3.00")).toBeNull();
    expect(
      screen.getByText(
        "Only entries between 5 Jan 2024 and 25 Jan 2024 were compared. A row whose date you moved outside that range counts as new.",
      ),
    ).toBeTruthy();
  });

  it("leaves a customer with nothing to add out of the summary and the plan", async () => {
    server.recorded = [entry()];
    renderPage();
    await uploadLines([HEADER, MILK, "New Person,018,charge,300,2024-01-16,"]);

    const summary = await screen.findByRole("table", {
      name: "Per-customer summary",
    });
    expect(within(summary).queryByText("Asha Verma")).toBeNull();
    expect(within(summary).getByText("New Person")).toBeTruthy();
    await userEvent.click(importButton());

    const [, plan] = importApi.importHistory.mock.calls[0]! as [
      string,
      { customers: unknown[]; transactions: unknown[] },
    ];
    expect(plan.customers).toEqual([{ name: "New Person", phone: "018" }]);
    expect(plan.transactions).toHaveLength(1);
  });

  it("stays on upload when the ledger cannot be read, and takes the same file again", async () => {
    importApi.getRecordedEntries.mockRejectedValueOnce(new Error("lost"));
    renderPage();
    const file = new File([THREE.join("\n")], "history.csv", { type: "text/csv" });

    await userEvent.upload(await fileInput(), file);
    expect(
      await screen.findByText(
        "Could not read this business's current records. Check the connection and try the file again.",
      ),
    ).toBeTruthy();

    await userEvent.upload(await fileInput(), file);
    expect(await screen.findByText(/3 will be added/)).toBeTruthy();
  });

  it("says it is checking and disables the file input meanwhile", async () => {
    let finish: (entries: RecordedEntry[]) => void = () => {};
    importApi.getRecordedEntries.mockImplementation(
      () => new Promise<RecordedEntry[]>((resolve) => (finish = resolve)),
    );
    renderPage();
    await uploadLines(THREE);

    const status = await screen.findByRole("status");
    expect(status.textContent).toBe("Checking what is already recorded…");
    expect(await fileInput()).toHaveProperty("disabled", true);

    finish([]);
    expect(await screen.findByText(/3 will be added/)).toBeTruthy();
  });

  it("forgets the choices when another file is chosen", async () => {
    server.recorded = [entry()];
    const changed = [HEADER, `${ASHA},charge,1600,2024-01-15,Milk`];
    renderPage();
    await uploadLines(changed);
    await userEvent.click(
      await screen.findByRole("button", { name: "Add as new" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Choose another file" }),
    );
    await uploadLines(changed, "again.csv");

    const choice = await screen.findByRole("group", { name: "Row 2: what to do" });
    for (const name of ["Add as new", "Skip"]) {
      expect(
        within(choice).getByRole("button", { name }).getAttribute("aria-pressed"),
      ).toBe("false");
    }
    expect(importButton()).toHaveProperty("disabled", true);
  });

  it("reports the recorded and skipped rows when done", async () => {
    server.recorded = [
      entry(),
      entry({ id: "t2", type: "payment", amount: 500, occurred_at: iso(20), note: "bKash" }),
    ];
    renderPage();
    await uploadLines([HEADER, MILK, `${ASHA},payment,600,2024-01-20,bKash`, BREAD]);
    await userEvent.click(
      await screen.findByRole("button", { name: "Skip" }),
    );
    await userEvent.click(importButton());

    expect(
      await screen.findByText("1 row was already recorded and skipped."),
    ).toBeTruthy();
    expect(screen.getByText("1 changed row was skipped.")).toBeTruthy();
  });

  it("leaves the skip sentences out when there is nothing to report", async () => {
    renderPage();
    await uploadLines(THREE);
    await userEvent.click(
      await screen.findByRole("button", { name: "Import 3 transactions" }),
    );

    expect(await screen.findByText("Import complete")).toBeTruthy();
    expect(screen.queryByText(/recorded and skipped|changed rows? w/)).toBeNull();
  });
});

const LOST =
  "The connection was lost before the reply arrived. We do not know whether the import was saved.";
const READS_FIRST =
  "Check again reads your ledger first, so nothing is added twice.";
const CHECK_FAILED =
  "Could not read your ledger. Check the connection and try again.";
const CHECKED =
  "Your ledger was checked again. Rows saved by the earlier try are under Already recorded.";
const SLOW =
  "A slow import may still be finishing. Wait a minute and check again before you import.";

const button = (name: string) => screen.queryByRole("button", { name });

async function importThree(error: Error) {
  server.importError = error;
  renderPage();
  await uploadLines(THREE);
  await userEvent.click(
    await screen.findByRole("button", { name: "Import 3 transactions" }),
  );
}

const lostReply = () => importThree(new AppError("network", "Network error."));

const checkAgain = async () =>
  userEvent.click(await screen.findByRole("button", { name: "Check again" }));

describe("ImportPage unknown outcome (R8)", () => {
  afterEach(() => onlineManager.setOnline(true));

  it("does not send an import clicked while offline, and reports it as unknown", async () => {
    server.importError = new AppError("network", "Network error.");
    renderPage();
    await uploadLines(THREE);
    const send = await screen.findByRole("button", {
      name: "Import 3 transactions",
    });
    onlineManager.setOnline(false);
    await userEvent.click(send);

    expect(
      await screen.findByRole("button", { name: "Check again" }),
    ).toBeTruthy();
    expect(importApi.importHistory).not.toHaveBeenCalled();
  });

  it("says a check made while offline could not read the ledger", async () => {
    await lostReply();
    onlineManager.setOnline(false);
    // The customers query pauses; the direct reads fail and end the check.
    importApi.getRecordedEntries.mockRejectedValueOnce(
      new AppError("network", "Network error."),
    );
    await checkAgain();

    expect(await screen.findByText(CHECK_FAILED)).toBeTruthy();
    expect(button("Check again")).toBeTruthy();
  });

  it("keeps today's text for a refusal raised before sending", async () => {
    await importThree(new AppError("forbidden", "View-only access."));

    expect(
      await screen.findByText(
        /View-only access\. — nothing was imported; the whole file was rolled back\./,
      ),
    ).toBeTruthy();
    expect(button("Try again")).toBeTruthy();
    expect(button("Check again")).toBeNull();
    await userEvent.click(button("Back to review")!);
    expect(importButton()).toBeTruthy();
  });

  it.each([
    ["a lost connection", new AppError("network", "Network error.")],
    ["an error without a reply", new AppError("unknown", "Something went wrong.")],
    ["a plain error", new Error("boom")],
  ])("does not promise a rollback after %s", async (_, error) => {
    await importThree(error);

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText(LOST)).toBeTruthy();
    expect(within(alert).getByText(READS_FIRST)).toBeTruthy();
    expect(button("Check again")).toBeTruthy();
    expect(button("Try again")).toBeNull();
    expect(button("Back to review")).toBeNull();
    expect(document.body.textContent).not.toMatch(/nothing was imported/i);
  });

  it("finds nothing left to add after a save that did succeed", async () => {
    await lostReply();
    server.recorded = THREE_RECORDED;
    await checkAgain();

    expect(await screen.findByText(CHECKED)).toBeTruthy();
    expect(screen.getByText(NOTHING_NEW)).toBeTruthy();
    expect(screen.getByText("Already recorded (3)")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Import \d/ })).toBeNull();
    expect(screen.queryByText(SLOW)).toBeNull();
    expect(button("Check again")).toBeNull();
  });

  it("offers the rows again, with a warning, after a save that did not", async () => {
    await lostReply();
    await checkAgain();

    expect(await screen.findByText(CHECKED)).toBeTruthy();
    expect(screen.getByText(SLOW)).toBeTruthy();
    expect(importButton().textContent).toBe("Import 3 transactions");
    expect(button("Check again")).toBeTruthy();

    // A new file starts without the earlier try's texts.
    await userEvent.click(button("Choose another file")!);
    await uploadLines(THREE);
    expect(await screen.findByText(/3 will be added/)).toBeTruthy();
    expect(screen.queryByText(CHECKED)).toBeNull();
    expect(button("Check again")).toBeNull();
  });

  it("moves focus to the note after a check, not on a first review", async () => {
    server.importError = new AppError("network", "Network error.");
    renderPage();
    await uploadLines(THREE);
    const send = await screen.findByRole("button", {
      name: "Import 3 transactions",
    });
    expect(document.activeElement).toBe(document.body);
    await userEvent.click(send);
    await checkAgain();

    const note = (await screen.findByText(CHECKED)).parentElement;
    expect(document.activeElement).toBe(note);

    // The note's own button unmounts the review too.
    await checkAgain();
    const again = (await screen.findByText(CHECKED)).parentElement;
    expect(document.activeElement).toBe(again);
  });

  it("clears the choices, since the rows may have moved", async () => {
    server.recorded = [entry()];
    server.importError = new AppError("network", "Network error.");
    renderPage();
    await uploadLines([HEADER, `${ASHA},charge,1600,2024-01-15,Milk`]);
    await userEvent.click(
      await screen.findByRole("button", { name: "Add as new" }),
    );
    await userEvent.click(importButton());
    await checkAgain();

    expect(await screen.findByText(CHECKED)).toBeTruthy();
    expect(button("Add as new")!.getAttribute("aria-pressed")).toBe("false");
    expect(importButton()).toHaveProperty("disabled", true);
  });

  it("says it is checking, and stays unknown when the check fails", async () => {
    await lostReply();
    let fail: (error: Error) => void = () => {};
    importApi.getRecordedEntries.mockImplementationOnce(
      () => new Promise<RecordedEntry[]>((_, reject) => (fail = reject)),
    );
    await checkAgain();

    const status = await screen.findByRole("status");
    expect(status.textContent).toBe("Checking your ledger…");
    expect(button("Check again")).toBeNull();

    fail(new Error("lost"));
    const alert = await screen.findByRole("alert");
    expect(await within(alert).findByText(CHECK_FAILED)).toBeTruthy();
    expect(within(alert).getByText(LOST)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Import \d/ })).toBeNull();

    await checkAgain();
    expect(await screen.findByText(CHECKED)).toBeTruthy();
  });

  it("never leaves an unchecked review to import from", async () => {
    await lostReply();
    await checkAgain();
    await screen.findByText(SLOW);
    importApi.getRecordedEntries.mockRejectedValueOnce(new Error("lost"));
    await checkAgain();

    expect(await screen.findByText(CHECK_FAILED)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Import \d/ })).toBeNull();
    expect(button("Back to review")).toBeNull();
  });

  it("refreshes the cached lists even when the read then fails", async () => {
    await lostReply();
    const invalidate = vi.spyOn(QueryClient.prototype, "invalidateQueries");
    importApi.getRecordedEntries.mockRejectedValueOnce(new Error("lost"));
    await checkAgain();

    expect(await screen.findByText(CHECK_FAILED)).toBeTruthy();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: customerKeys.all("b1") });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: transactionKeys.all("b1") });
    invalidate.mockRestore();
  });
});

const REFUSAL =
  "Another import finished after you checked this file. Check it again.";
const CHANGED_FILE = [HEADER, `${ASHA},charge,1600,2024-01-15,Milk`];
const sentPlan = () => importApi.importHistory.mock.calls[0]![1] as ImportPlan;

describe("ImportPage update and overlap (R16, R17)", () => {
  it("offers Update first on a clear row and not on an unclear one", async () => {
    server.recorded = [entry()];
    renderPage();
    await uploadLines(CHANGED_FILE);

    const choice = await screen.findByRole("group", { name: "Row 2: what to do" });
    expect(
      within(choice).getAllByRole("button").map((b) => b.textContent),
    ).toEqual(["Update", "Add as new", "Skip"]);
    expect(button("Update all")).toBeTruthy();
    expect(
      screen.getByText(
        "Update changes the recorded entry and keeps its old values in the history. Add as new keeps the recorded entry, so both will count. Skip leaves your ledger as it is.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText("Choose Update, Add as new or Skip for 1 changed row first."),
    ).toBeTruthy();
  });

  it("hides Update and Update all when every row is unclear", async () => {
    server.recorded = [entry(), entry({ id: "t2", amount: 1550 })];
    renderPage();
    await uploadLines(CHANGED_FILE);

    const choice = await screen.findByRole("group", { name: "Row 2: what to do" });
    expect(
      within(choice).getAllByRole("button").map((b) => b.textContent),
    ).toEqual(["Add as new", "Skip"]);
    expect(button("Update all")).toBeNull();
  });

  it("leaves unclear rows undecided on Update all", async () => {
    server.recorded = [entry(), entry({ id: "t2", amount: 75, note: "Eggs", occurred_at: iso(25) })];
    renderPage();
    await uploadLines([
      HEADER,
      `${ASHA},charge,1600,2024-01-15,Milk`,
      `${ASHA},charge,80,2024-01-25,Eggs`,
      `${ASHA},charge,90,2024-01-25,Eggs`,
    ]);
    await userEvent.click(await screen.findByRole("button", { name: "Update all" }));

    expect(
      screen.getByText("Choose Update, Add as new or Skip for 2 changed rows first."),
    ).toBeTruthy();
    expect(screen.getByText("1 recorded entry will be updated.")).toBeTruthy();
  });

  it("sends chosen updates", async () => {
    server.recorded = [entry()];
    server.result = { customers_created: 0, transactions_created: 0, transactions_updated: 1 };
    importApi.getLastImport.mockImplementation(async () => 7);
    renderPage();
    await uploadLines(CHANGED_FILE);
    await userEvent.click(await screen.findByRole("button", { name: "Update" }));

    expect(screen.getByText("1 recorded entry will be updated.")).toBeTruthy();
    const summary = screen.getByRole("table", { name: "Per-customer summary" });
    expect(within(summary).getByText("₹5,100.00")).toBeTruthy(); // 5000 + 100
    await userEvent.click(screen.getByRole("button", { name: "Update 1 entry" }));

    expect(sentPlan().transactions).toEqual([]);
    expect(sentPlan().lastImport).toBe(7);
    expect(sentPlan().updates).toEqual([
      {
        id: "t1",
        old: { type: "charge", amount: 1500, occurred_at: iso(15), note: "Milk" },
        new: { type: "charge", amount: 1600, occurred_at: iso(15), note: "Milk" },
      },
    ]);
    expect(await screen.findByText("1 entry updated.")).toBeTruthy();
  });

  it("names both counts on the button", async () => {
    server.recorded = [entry()];
    renderPage();
    await uploadLines([...CHANGED_FILE, BREAD]);
    await userEvent.click(await screen.findByRole("button", { name: "Update" }));

    expect(button("Import 1 and update 1")).toBeTruthy();
  });

  it("reads the last import before the recorded entries, on every check", async () => {
    server.importError = new AppError("network", "Network error.");
    renderPage();
    await fileInput();
    // The page reads the customers once on opening.
    await waitFor(() => expect(importApi.getImportCustomers).toHaveBeenCalled());

    async function readsWait(start: () => Promise<unknown>) {
      let reply: () => void = () => {};
      importApi.getLastImport.mockImplementationOnce(
        () => new Promise<null>((resolve) => (reply = () => resolve(null))),
      );
      importApi.getRecordedEntries.mockClear();
      importApi.getImportCustomers.mockClear();
      await start();
      expect(importApi.getRecordedEntries).not.toHaveBeenCalled();
      expect(importApi.getImportCustomers).not.toHaveBeenCalled();
      reply();
      await waitFor(() => expect(importApi.getRecordedEntries).toHaveBeenCalled());
      expect(importApi.getImportCustomers).toHaveBeenCalled();
    }

    await readsWait(() => uploadLines(THREE));
    await userEvent.click(
      await screen.findByRole("button", { name: "Import 3 transactions" }),
    );
    await readsWait(checkAgain);
    expect(await screen.findByText(CHECKED)).toBeTruthy();
  });

  it("says it is updating, not importing, when nothing is added", async () => {
    server.recorded = [entry()];
    importApi.importHistory.mockImplementation(() => new Promise(() => {}));
    renderPage();
    await uploadLines(CHANGED_FILE);
    await userEvent.click(await screen.findByRole("button", { name: "Update" }));
    await userEvent.click(screen.getByRole("button", { name: "Update 1 entry" }));

    expect(screen.getByRole("status").textContent).toBe("Updating 1 entry…");
  });

  it("keeps the refusal on screen when the check after it fails", async () => {
    await importThree(new AppError("unknown", REFUSAL, { answered: true }));
    importApi.getRecordedEntries.mockRejectedValueOnce(new Error("lost"));
    await checkAgain();

    expect(await screen.findByText(CHECK_FAILED)).toBeTruthy();
    expect(screen.getByText(new RegExp(REFUSAL))).toBeTruthy();
    expect(button("Check again")).toHaveProperty("disabled", false);
    expect(screen.queryByText(LOST)).toBeNull();
  });

  it("asks to check again when another import finished first", async () => {
    await importThree(new AppError("unknown", REFUSAL, { answered: true }));

    expect(await screen.findByText(new RegExp(REFUSAL))).toBeTruthy();
    server.importError = null;
    importApi.getLastImport.mockImplementation(async () => 8);
    await checkAgain();
    const note = await screen.findByText("Your ledger was checked again.");
    expect(document.activeElement).toBe(note.parentElement);
    expect(screen.queryByText(CHECKED)).toBeNull();
    expect(screen.queryByText(SLOW)).toBeNull();
    expect(button("Check again")).toBeNull();
    await userEvent.click(
      await screen.findByRole("button", { name: "Import 3 transactions" }),
    );

    expect(importApi.getLastImport).toHaveBeenCalledTimes(2);
    expect((importApi.importHistory.mock.calls[1]![1] as ImportPlan).lastImport).toBe(8);
  });
});
