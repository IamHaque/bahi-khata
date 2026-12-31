import { describe, expect, it } from "vitest";
import { whatsappNumber, whatsappReminderUrl } from "../whatsapp";

describe("whatsappNumber (R12)", () => {
  it.each([
    "9876543210",
    "98765 43210",
    "098765-43210",
    "919876543210",
    "+91 98765 43210",
    "0091 9876543210",
    "(+91) 98765.43210",
  ])("reads %s as an Indian mobile", (phone) => {
    expect(whatsappNumber(phone)).toBe("919876543210");
  });

  it("keeps another country's number that has its code", () => {
    expect(whatsappNumber("+880 1711-000000")).toBe("8801711000000");
  });

  it.each([
    null,
    "",
    "  ",
    "01711 000000",
    "12345",
    "1234567890",
    "022 2345 6789",
    "9876543210 / 9123456780",
    "98765,43210",
    "call 9876543210",
    "+0 9876543210",
    "+91 09876543210",
    "+12345",
    "+1234567890123456",
  ])("rejects %j", (phone) => {
    expect(whatsappNumber(phone)).toBeNull();
  });
});

describe("whatsappReminderUrl", () => {
  const base = { customer: "Mizanur Rahman", business: "Rahim Traders", balance: 19531, days: 41 };
  const textOf = (url: string) => new URL(url).searchParams.get("text");

  it("pre-fills the reminder", () => {
    const url = whatsappReminderUrl("919876543210", base);
    expect(url.startsWith("https://wa.me/919876543210?text=")).toBe(true);
    expect(textOf(url)).toBe(
      "Hello Mizanur Rahman, this is a reminder from Rahim Traders. Your outstanding balance is ₹19,531.00. Your last payment was 41 days ago. Thank you.",
    );
  });

  it.each([29, null])("leaves out the last payment when days is %s", (days) => {
    expect(textOf(whatsappReminderUrl("919876543210", { ...base, days }))).not.toContain("last payment");
  });

  it("leaves out an empty business name", () => {
    expect(textOf(whatsappReminderUrl("919876543210", { ...base, business: "" }))).toContain("this is a reminder. Your");
  });

  it("keeps & and # in a name", () => {
    const url = whatsappReminderUrl("919876543210", { ...base, customer: "A & B #1" });
    expect(textOf(url)).toContain("Hello A & B #1,");
  });
});
