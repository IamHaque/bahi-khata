import { describe, it, expect } from "vitest";
import { csvNumber, csvPhone, escapeCsvCell, toCsv } from "@/features/import-export/csv";

// S-39 — the safe-CSV rule the PRD pins: any cell beginning with =, +,
// - or @ is prefixed so no spreadsheet executes it on open.

describe("escapeCsvCell (S-39)", () => {
  it.each(["=1+1", "+SUM(A1)", "-cmd|' /C calc'!A0", "@x", "-5", "\t=1", "\r=1"])("protects text %s", (text) => {
    expect(escapeCsvCell(text)).toBe(text.includes("\r") ? `"'${text}"` : `'${text}`);
  });
  it("writes explicit numeric cells as numbers that sum after parsing", () => {
    const csv = toCsv(["amount"], [[csvNumber(-500)], [csvNumber(200)]]);
    expect(csv).toBe("amount\n-500\n200");
    expect(csv.split("\n").slice(1).map(Number).reduce((sum, n) => sum + n, 0)).toBe(-300);
    expect(escapeCsvCell(csvNumber(1234.5))).toBe("1234.5");
    expect(() => escapeCsvCell(csvNumber(Infinity))).toThrow();
    expect(() => escapeCsvCell(csvNumber(NaN))).toThrow();
  });
  it("prefixes the four formula markers", () => {
    expect(escapeCsvCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(escapeCsvCell("+1+cmd|' /C calc'!A0")).toBe("'+1+cmd|' /C calc'!A0");
    expect(escapeCsvCell("-2+3")).toBe("'-2+3");
    expect(escapeCsvCell("@here")).toBe("'@here");
  });

  it("leaves a plain + number in a phone column as typed (R23)", () => {
    expect(escapeCsvCell(csvPhone("+880 1711-000000"))).toBe("+880 1711-000000");
    expect(escapeCsvCell(csvPhone("+44 (20) 7946"))).toBe("+44 (20) 7946");
    expect(escapeCsvCell(csvPhone("+1+cmd"))).toBe("'+1+cmd");
    expect(escapeCsvCell(csvPhone("=1"))).toBe("'=1");
    expect(escapeCsvCell(csvPhone("+ -"))).toBe("'+ -");
    // Outside a phone column the same text stays protected.
    expect(escapeCsvCell("+880")).toBe("'+880");
  });

  it("protects a hyphenated phone number that no space separates (R6)", () => {
    expect(escapeCsvCell(csvPhone("+880-1711-000000"))).toBe("'+880-1711-000000");
    expect(escapeCsvCell(csvPhone("+880 - 1711"))).toBe("'+880 - 1711");
    for (const phone of [
      "+880 1711-000000",
      "+91-98765 43210",
      "+880 1711 000000",
      "+44 (20) 7946",
      "+8801711000000",
    ]) {
      expect(escapeCsvCell(csvPhone(phone))).toBe(phone);
    }
  });

  it("leaves ordinary cells and bare numbers alone", () => {
    expect(escapeCsvCell("Asha Verma")).toBe("Asha Verma");
    expect(escapeCsvCell(1500)).toBe("1500");
    // Unmarked cells default to text; numeric columns opt in with csvNumber.
    expect(escapeCsvCell(-500)).toBe("'-500");
  });

  it("quotes separators, quotes and newlines", () => {
    expect(escapeCsvCell("a,b")).toBe('"a,b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell("line1\nline2")).toBe('"line1\nline2"');
  });

  it("prefixes BEFORE quoting so the apostrophe survives", () => {
    expect(escapeCsvCell("=A1,B2")).toBe('"\'=A1,B2"');
  });
});

describe("toCsv (S-39)", () => {
  it("writes the header row then one row per record", () => {
    const csv = toCsv(
      ["name", "balance"],
      [
        ["Asha", 1500],
        ["Rahim", -200],
      ],
    );
    expect(csv).toBe("name,balance\nAsha,1500\nRahim,'-200");
  });

  it("writes just the header when there are no rows", () => {
    expect(toCsv(["name", "phone"], [])).toBe("name,phone");
  });
});
