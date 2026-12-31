import { describe, it, expect } from "vitest";
import { parseAndValidateCsv, groupByCustomer } from "@/lib/csv-import";

describe("parseAndValidateCsv", () => {
  const VALID_HEADER = "customer_name,customer_phone,type,amount,date,note";

  it("parses a fully valid file", () => {
    const csv = [
      VALID_HEADER,
      "Rahul,9876543210,charge,500,2024-01-15,Groceries",
      "Priya,,payment,200,2024-01-14,Cash payment",
    ].join("\n");

    const result = parseAndValidateCsv(csv);

    expect(result.invalidRows).toHaveLength(0);
    expect(result.validRows).toHaveLength(2);
    const [first, second] = result.validRows;
    expect(first!.customer_name).toBe("Rahul");
    expect(first!.type).toBe("charge");
    expect(first!.amount).toBe(500);
    expect(second!.customer_name).toBe("Priya");
    expect(second!.type).toBe("payment");
    expect(second!.amount).toBe(200);
  });

  it("returns error for empty file", () => {
    const result = parseAndValidateCsv("");
    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows).toHaveLength(1);
    expect(result.invalidRows[0]!.field).toBe("file");
  });

  it("returns error for missing required columns", () => {
    const csv = ["customer_name,phone\ndata1,data2"].join("\n");
    const result = parseAndValidateCsv(csv);
    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows[0]!.field).toBe("headers");
    expect(result.invalidRows[0]!.message).toContain("Missing required columns");
  });

  it("rejects row with missing customer name", () => {
    const csv = [
      VALID_HEADER,
      ",9876543210,charge,500,2024-01-15,note",
    ].join("\n");

    const result = parseAndValidateCsv(csv);
    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows).toHaveLength(1);
    expect(result.invalidRows[0]!.field).toBe("customer_name");
  });

  it("rejects row with invalid type", () => {
    const csv = [
      VALID_HEADER,
      "Rahul,9876543210,refund,500,2024-01-15,note",
    ].join("\n");

    const result = parseAndValidateCsv(csv);
    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows).toHaveLength(1);
    expect(result.invalidRows[0]!.field).toBe("type");
  });

  it("rejects row with non-numeric amount", () => {
    const csv = [
      VALID_HEADER,
      "Rahul,9876543210,charge,abc,2024-01-15,note",
    ].join("\n");

    const result = parseAndValidateCsv(csv);
    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows).toHaveLength(1);
    expect(result.invalidRows[0]!.field).toBe("amount");
  });

  it("rejects row with zero amount", () => {
    const csv = [
      VALID_HEADER,
      "Rahul,9876543210,charge,0,2024-01-15,note",
    ].join("\n");

    const result = parseAndValidateCsv(csv);
    expect(result.invalidRows).toHaveLength(1);
    expect(result.invalidRows[0]!.field).toBe("amount");
  });

  it("rejects row with negative amount", () => {
    const csv = [
      VALID_HEADER,
      "Rahul,9876543210,charge,-100,2024-01-15,note",
    ].join("\n");

    const result = parseAndValidateCsv(csv);
    expect(result.invalidRows).toHaveLength(1);
    expect(result.invalidRows[0]!.field).toBe("amount");
  });

  it("rejects row with future date", () => {
    const csv = [
      VALID_HEADER,
      "Rahul,9876543210,charge,500,2099-12-31,note",
    ].join("\n");

    const result = parseAndValidateCsv(csv);
    expect(result.invalidRows).toHaveLength(1);
    expect(result.invalidRows[0]!.field).toBe("date");
  });

  it("rejects row with unparseable date", () => {
    const csv = [
      VALID_HEADER,
      "Rahul,9876543210,charge,500,not-a-date,note",
    ].join("\n");

    const result = parseAndValidateCsv(csv);
    expect(result.invalidRows).toHaveLength(1);
    expect(result.invalidRows[0]!.field).toBe("date");
  });

  it("accepts amount with rupee symbol and commas", () => {
    const csv = [
      VALID_HEADER,
      'Rahul,9876543210,charge,"₹1,500",2024-01-15,note',
    ].join("\n");

    const result = parseAndValidateCsv(csv);
    expect(result.validRows).toHaveLength(1);
    expect(result.validRows[0]!.amount).toBe(1500);
  });

  it("accepts case-insensitive type", () => {
    const csv = [
      VALID_HEADER,
      "Rahul,9876543210,Charge,500,2024-01-15,note",
    ].join("\n");

    const result = parseAndValidateCsv(csv);
    expect(result.validRows).toHaveLength(1);
    expect(result.validRows[0]!.type).toBe("charge");
  });

  it("produces multiple errors for multiple invalid rows", () => {
    const csv = [
      VALID_HEADER,
      ",9876543210,charge,500,2024-01-15,note",
      "Rahul,9876543210,refund,500,2024-01-15,note",
      "Priya,9876543210,charge,abc,2024-01-15,note",
    ].join("\n");

    const result = parseAndValidateCsv(csv);
    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows).toHaveLength(3);
  });
});

describe("groupByCustomer", () => {
  it("groups rows with same name and phone into one customer", () => {
    const rows = [
      {
        customer_name: "Rahul",
        customer_phone: "9876543210",
        type: "charge" as const,
        amount: 500,
        date: "2024-01-15T00:00:00.000Z",
        note: "",
        rowNumber: 2,
      },
      {
        customer_name: "Rahul",
        customer_phone: "9876543210",
        type: "payment" as const,
        amount: 200,
        date: "2024-01-16T00:00:00.000Z",
        note: "",
        rowNumber: 3,
      },
    ];

    const groups = groupByCustomer(rows);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.customerName).toBe("Rahul");
    expect(groups[0]!.customerPhone).toBe("9876543210");
    expect(groups[0]!.transactions).toHaveLength(2);
  });

  it("groups rows with same name but different phone as separate customers", () => {
    const rows = [
      {
        customer_name: "Rahul",
        customer_phone: "9876543210",
        type: "charge" as const,
        amount: 500,
        date: "2024-01-15T00:00:00.000Z",
        note: "",
        rowNumber: 2,
      },
      {
        customer_name: "Rahul",
        customer_phone: "9999999999",
        type: "charge" as const,
        amount: 300,
        date: "2024-01-16T00:00:00.000Z",
        note: "",
        rowNumber: 3,
      },
    ];

    const groups = groupByCustomer(rows);
    expect(groups).toHaveLength(2);
  });

  it("groups rows with same name and no phone as one customer", () => {
    const rows = [
      {
        customer_name: "Rahul",
        customer_phone: "",
        type: "charge" as const,
        amount: 500,
        date: "2024-01-15T00:00:00.000Z",
        note: "",
        rowNumber: 2,
      },
      {
        customer_name: "Rahul",
        customer_phone: "",
        type: "payment" as const,
        amount: 200,
        date: "2024-01-16T00:00:00.000Z",
        note: "",
        rowNumber: 3,
      },
    ];

    const groups = groupByCustomer(rows);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.transactions).toHaveLength(2);
  });

  it("handles empty input", () => {
    const groups = groupByCustomer([]);
    expect(groups).toHaveLength(0);
  });
});

// BUG-003 regression guard: date-only strings like "2024-01-15" must parse
// to the local calendar date 2024-01-15, not shift by a day in timezones
// ahead of UTC (e.g. IST).
describe("BUG-003 timezone regression (STORY-035)", () => {
  it("date-only string '2024-01-15' parses to local date 2024-01-15", () => {
    const csv = [
      "customer_name,customer_phone,type,amount,date,note",
      "Rahul,9876543210,charge,500,2024-01-15,note",
    ].join("\n");

    const result = parseAndValidateCsv(csv);
    expect(result.validRows).toHaveLength(1);

    const parsed = new Date(result.validRows[0]!.date);
    expect(parsed.getFullYear()).toBe(2024);
    expect(parsed.getMonth()).toBe(0); // January (0-indexed)
    expect(parsed.getDate()).toBe(15);
  });
});

describe("R4 dates, amounts and row numbers", () => {
  const HEADER = "customer_name,type,amount,date";
  const parseRow = (amount: string, date: string) =>
    parseAndValidateCsv(`${HEADER}\nAsha,charge,"${amount}","${date}"`);

  const pad = (n: number) => String(n).padStart(2, "0");
  const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  it.each(["05/01/2024", "05-01-2024", "2024-01-05"])("reads %s as 5 January 2024", (date) => {
    expect(parseRow("10", date).validRows[0]?.date).toBe(new Date(2024, 0, 5).toISOString());
  });

  it("accepts today", () => {
    expect(parseRow("10", isoDay(today)).validRows[0]?.date).toBe(today.toISOString());
  });

  it.each([
    "31/02/2024", "2024-02-31", "05/01-2024", "Jan 5 2024", "2024-1-5", "5/1/2024",
    "2024-01-05T10:00", isoDay(tomorrow), "",
  ])("rejects the date %j", (date) => {
    const result = parseRow("10", date);
    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows).toEqual([
      {
        rowNumber: 2,
        field: "date",
        message: `Invalid date "${date}". Use YYYY-MM-DD, DD/MM/YYYY or DD-MM-YYYY, not in the future`,
      },
    ]);
  });

  it.each([
    ["₹1,500", 1500], ["₹ 1,500", 1500], ["1,23,456.50", 123456.5], ["123,456.50", 123456.5],
    ["1500", 1500], ["999999999.99", 999999999.99],
    ["12,34,567.89", 1234567.89], ["0.50", 0.5],
  ])("accepts the amount %s", (text, amount) => {
    expect(parseRow(text, "2024-01-05").validRows[0]?.amount).toBe(amount);
  });

  it.each(["1 2", "1,2,3", "12,34", "1.234", "-5", "0", "₹  5", "1e3", "1000000000", "0,500", "00,500"])(
    "rejects the amount %j",
    (text) => {
      const result = parseRow(text, "2024-01-05");
      expect(result.validRows).toHaveLength(0);
      expect(result.invalidRows).toEqual([
        {
          rowNumber: 2,
          field: "amount",
          message: `Invalid amount "${text}". Use a number above zero such as 1500, 1,500 or 1,500.50`,
        },
      ]);
    },
  );

  it("counts blank lines when numbering rows", () => {
    const result = parseAndValidateCsv(`${HEADER}\n\nAsha,charge,abc,2024-01-05`);
    expect(result.invalidRows[0]?.rowNumber).toBe(3);
  });

  it("takes the first non-blank line as the header", () => {
    const result = parseAndValidateCsv(`\n\n${HEADER}\nAsha,charge,10,2024-01-05`);
    expect(result.validRows[0]?.rowNumber).toBe(4);
  });
});

describe("values beyond the header columns", () => {
  const tooMany = [
    {
      rowNumber: 2,
      field: "row",
      message: "Too many values. Put quotes around text or amounts that contain a comma",
    },
  ];

  it.each([
    ["customer_name,type,date,amount", "Asha,charge,2024-01-05,1,500"],
    ["customer_name,type,date,amount,note", "Asha,charge,2024-01-05,1,500,Milk"],
    ["customer_name,type,date,amount,note", "Asha,charge,2024-01-05,10,milk, bread"],
  ])("refuses a row with more values than %s", (header, line) => {
    const result = parseAndValidateCsv(`${header}\n${line}`);
    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows).toEqual(tooMany);
  });

  it('accepts a quoted "1,500" in the last column', () => {
    const result = parseAndValidateCsv('customer_name,type,date,amount\nAsha,charge,2024-01-05,"1,500"');
    expect(result.invalidRows).toEqual([]);
    expect(result.validRows[0]?.amount).toBe(1500);
  });

  it("accepts trailing empty values", () => {
    const result = parseAndValidateCsv("customer_name,type,date,amount\nAsha,charge,2024-01-05,10,, ,");
    expect(result.invalidRows).toEqual([]);
    expect(result.validRows).toHaveLength(1);
  });
});

describe("empty headings", () => {
  const HEADING = "customer_name,type,amount,date,";

  it("refuses a value under a heading that was dropped from the end", () => {
    const result = parseAndValidateCsv(`${HEADING}\nAsha,charge,1,500,2024-01-05`);
    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows).toEqual([
      {
        rowNumber: 2,
        field: "row",
        message: "Too many values. Put quotes around text or amounts that contain a comma",
      },
    ]);
  });

  it("imports a file whose heading and rows all end in a comma", () => {
    const result = parseAndValidateCsv(`${HEADING}\nAsha,charge,10,2024-01-05,`);
    expect(result.invalidRows).toEqual([]);
    expect(result.validRows).toHaveLength(1);
  });

  it("refuses a value under an empty heading in the middle", () => {
    const result = parseAndValidateCsv(
      "customer_name,type,,amount,date\nAsha,charge,x,10,2024-01-05",
    );
    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows[0]?.message).toMatch(/^Too many values/);
  });
});

describe("text length limits", () => {
  const parse = (name: string, note: string) =>
    parseAndValidateCsv(
      `customer_name,type,amount,date,note\n${name},charge,10,2024-01-05,${note}`,
    );

  it("takes a name of 100 characters and a note of 500", () => {
    expect(parse("a".repeat(100), "b".repeat(500)).invalidRows).toEqual([]);
  });

  it.each([
    ["customer_name", "a".repeat(101), "", "Customer name is longer than 100 characters"],
    ["note", "Asha", "b".repeat(501), "Note is longer than 500 characters"],
  ])("reports a long %s as a row problem", (field, name, note, message) => {
    const result = parse(name, note);
    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows).toEqual([{ rowNumber: 2, field, message }]);
  });
});
