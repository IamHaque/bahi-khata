import { describe, it, expect } from "vitest";
import { AppError, toAppError } from "@/lib/AppError";

describe("toAppError", () => {
  it("passes AppError through unchanged", () => {
    const err = new AppError("forbidden", "nope");
    expect(toAppError(err)).toBe(err);
  });

  it("maps TypeError (fetch failure) to network", () => {
    const err = toAppError(new TypeError("Failed to fetch"));
    expect(err.code).toBe("network");
    expect(err.message).toMatch(/network/i);
  });

  it("maps SQLSTATE 42501 to forbidden", () => {
    const err = toAppError({ code: "42501", message: "permission denied" });
    expect(err.code).toBe("forbidden");
  });

  it("maps row-level security message to forbidden", () => {
    const err = toAppError({
      code: "42501",
      message: "new row violates row-level security policy for table customers",
    });
    expect(err.code).toBe("forbidden");
  });

  it("maps unique violation to validation", () => {
    const err = toAppError({ code: "23505", message: "duplicate key" });
    expect(err.code).toBe("validation");
  });

  it("keeps the database code, and none for a network failure", () => {
    expect(toAppError({ code: "23505", message: "duplicate key" }).dbCode).toBe("23505");
    expect(toAppError(new TypeError("Failed to fetch")).dbCode).toBeUndefined();
    expect(toAppError({ code: "", message: "TypeError: Load failed" }).dbCode).toBeUndefined();
  });

  it("maps foreign key violation to validation", () => {
    const err = toAppError({ code: "23503", message: "fkey" });
    expect(err.code).toBe("validation");
  });

  it("maps 22001 (value too long) to validation, showing the database message (S-51)", () => {
    // S-51 changed this: the v3 database functions author user-safe
    // messages, so the message now travels through for 22001.
    const err = toAppError({
      code: "22001",
      message: "Name must be 100 characters or fewer.",
    });
    expect(err.code).toBe("validation");
    expect(err.message).toBe("Name must be 100 characters or fewer.");
  });

  it("maps other Postgres data errors to validation with a user-safe message", () => {
    const err = toAppError({
      code: "22003",
      message: "numeric field overflow",
    });
    expect(err.code).toBe("validation");
    expect(err.message).not.toMatch(/numeric field overflow/);
  });

  it("maps SQLSTATE P0002 to notFound with the database message (S-51)", () => {
    const err = toAppError({
      code: "P0002",
      message: "Customer not found.",
    });
    expect(err.code).toBe("notFound");
    expect(err.message).toBe("Customer not found.");
  });

  it("falls back to a friendly notFound message when P0002 carries none", () => {
    const err = toAppError({ code: "P0002" });
    expect(err.code).toBe("notFound");
    expect(err.message).toBe("That item no longer exists.");
  });

  it("maps SQLSTATE 55000 to conflict with the database message (S-51)", () => {
    const err = toAppError({
      code: "55000",
      message: "Restore the customer first.",
    });
    expect(err.code).toBe("conflict");
    expect(err.message).toBe("Restore the customer first.");
  });

  it("maps Postgrest errors to unknown with a user-safe message", () => {
    const err = toAppError({ code: "PGRST116", message: "The result contains 0 rows" });
    expect(err.code).toBe("unknown");
    expect(err.message).not.toMatch(/PGRST/);
  });

  it("maps generic errors to unknown", () => {
    const err = toAppError(new Error("weird"));
    expect(err.code).toBe("unknown");
    expect(err.message).toBe("Something went wrong. Please try again.");
  });

  it("maps non-error values to unknown", () => {
    expect(toAppError("oops").code).toBe("unknown");
    expect(toAppError(null).code).toBe("unknown");
    expect(toAppError(undefined).code).toBe("unknown");
  });

  it.each([
    "TypeError: Failed to fetch",
    "AbortError: signal is aborted without reason",
    "TimeoutError: signal timed out",
    "TypeError: NetworkError when attempting to fetch resource.",
    "TypeError: Load failed",
  ])("maps a failed fetch object to network, unanswered: %s", (message) => {
    const err = toAppError({ code: "", message });
    expect(err.code).toBe("network");
    expect(err.answered).toBe(false);
  });

  it("maps an aborted DOMException to network, unanswered", () => {
    const err = toAppError(new DOMException("The operation was aborted.", "AbortError"));
    expect(err.code).toBe("network");
    expect(err.answered).toBe(false);
  });

  it("maps a timed-out DOMException to network, unanswered", () => {
    const err = toAppError(new DOMException("x", "TimeoutError"));
    expect(err.code).toBe("network");
    expect(err.answered).toBe(false);
  });

  it.each(["P0001", "42501", "23505", "57014", "PGRST116"])(
    "records that the database answered for %s",
    (code) => {
      expect(toAppError({ code, message: "x" }).answered).toBe(true);
    },
  );

  it.each(["08006", "57P01", "PGRST000", "PGRST003"])(
    "treats broken connection code %s as unanswered",
    (code) => {
      expect(toAppError({ code, message: "x" }).answered).toBe(false);
    },
  );

  it("treats a gateway error without a code as unknown and unanswered", () => {
    const err = toAppError({ message: "<html>502 Bad Gateway</html>" });
    expect(err.code).toBe("unknown");
    expect(err.answered).toBe(false);
  });

  it("does not count a numeric code as an answer", () => {
    expect(toAppError({ code: 504, message: "x" }).answered).toBe(false);
  });

  it("does not call a statement timeout a network error", () => {
    const err = toAppError({
      code: "57014",
      message: "canceling statement due to statement timeout",
    });
    expect(err.code).not.toBe("network");
  });

  it("keeps the answered value of an AppError passed through", () => {
    expect(toAppError(new AppError("unknown", "x", { answered: true })).answered).toBe(true);
    expect(toAppError(new AppError("unknown", "x")).answered).toBe(false);
  });
});
