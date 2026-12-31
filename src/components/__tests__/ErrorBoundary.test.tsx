import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { reportError } from "@/lib/errorReporting";

vi.mock("@/lib/errorReporting", () => ({ reportError: vi.fn() }));

const failure = new Error("boom");

function Broken(): never {
  throw failure;
}

describe("ErrorBoundary", () => {
  it("shows the fallback and reports the error as a render failure", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );

    expect(screen.getByText("Something went wrong")).toBeTruthy();
    expect(reportError).toHaveBeenCalledWith(failure, "render");
    vi.restoreAllMocks();
  });
});
