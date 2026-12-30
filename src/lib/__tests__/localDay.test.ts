import { afterEach, describe, expect, it, vi } from "vitest";
import { localDay } from "../localDay";

describe("localDay", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("gives the local calendar day of an instant", () => {
    // In UTC (CI) a UTC-based helper would pass, so pin a zone ahead of it.
    vi.stubEnv("TZ", "Asia/Kolkata");
    expect(new Date(2024, 0, 5).getTimezoneOffset()).toBe(-330);

    expect(localDay(new Date(2024, 0, 5, 0, 0))).toBe("2024-01-05");
    expect(localDay(new Date(2024, 0, 15, 23, 59, 59))).toBe("2024-01-15");
    expect(localDay(new Date(2024, 11, 31, 23, 30).toISOString())).toBe("2024-12-31");
  });
});
