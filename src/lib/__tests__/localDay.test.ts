import { describe, expect, it } from "vitest";
import { localDay } from "../localDay";

// dates are built with the local constructor, so the machine's zone does not matter
describe("localDay", () => {
  it("gives the local calendar day of an instant", () => {
    expect(localDay(new Date(2024, 0, 5, 0, 0))).toBe("2024-01-05");
    expect(localDay(new Date(2024, 0, 15, 23, 59, 59))).toBe("2024-01-15");
    expect(localDay(new Date(2024, 11, 31, 23, 30).toISOString())).toBe("2024-12-31");
  });
});
