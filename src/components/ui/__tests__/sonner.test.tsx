import { describe, it, expect, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/contexts/ThemeContext";

afterEach(() => localStorage.clear());

describe("Toaster", () => {
  it("follows the app theme", async () => {
    localStorage.setItem("bahikhata-theme", "dark");
    render(
      <ThemeProvider>
        <Toaster />
      </ThemeProvider>,
    );
    act(() => {
      toast("Saved");
    });

    const toasted = await screen.findByText("Saved");
    expect(
      toasted.closest("[data-sonner-toaster]")?.getAttribute("data-sonner-theme"),
    ).toBe("dark");
  });
});
