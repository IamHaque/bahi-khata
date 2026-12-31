import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { RouteFallback } from "@/components/app/RouteFallback";

// Same supabase mock as src/test/app-render.tsx: AuthProvider resolves a
// null session, so the app redirects to the (lazily loaded) login page.
vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: () => {} } },
      }),
      signInWithOAuth: async () => ({ error: null }),
      signOut: async () => ({ error: null }),
    },
  },
}));

describe("App route splitting (S-48)", () => {
  // The build's chunks are checked by `npm run build && npm run
  // audit:bundle` (and CI's bundle guard). Here we pin the source shape
  // that produces them: every page lazy.
  const source = readFileSync("src/App.tsx", "utf8");

  it("lazy-loads every page (none imported statically)", () => {
    const lazyCalls = source.match(/lazy\(/g) ?? [];
    // Every page, the dev gallery and the not-found page.
    expect(lazyCalls).toHaveLength(16);
    // No static page imports survive: nothing matches the old pattern.
    expect(source).not.toMatch(/import \{ (LoginPage|DashboardPage|CustomersPage) \}/);
  });

  it("preloads the login chunk through the same import as its route", () => {
    expect(source.match(/import\( "@\/features\/auth\/pages\/LoginPage"\)/g)).toHaveLength(1);
    expect(source).toContain("<ProtectedRoute preload={loadLogin} />");
    expect(source).toMatch(/lazy\(\(\) =>\s+loadLogin\(\)/);
  });

  it("renders the login route across the Suspense boundary without an uncaught error", async () => {
    const { default: App } = await import("@/App");
    window.history.pushState({}, "", "/");
    render(<App />);
    // No session -> ProtectedRoute redirects -> login chunk loads -> page
    // renders. If the lazy import failed, this would reject instead.
    const button = await screen.findByRole("button", {
      name: /Continue with Google/,
    });
    expect(button).toBeTruthy();
  }, 15000);
});

describe("unknown address", () => {
  it("shows the not-found page with a way back, and its own tab title", async () => {
    const { default: App } = await import("@/App");
    window.history.pushState({}, "", "/nope");
    const { unmount } = render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeTruthy();
    expect(screen.getByText("This page does not exist.")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Go to the app" }).getAttribute("href"),
    ).toBe("/");
    expect(document.title).toBe("Page not found · BahiKhata");

    unmount();
    expect(document.title).toBe("BahiKhata");
  }, 15000);
});

describe("RouteFallback (S-48)", () => {
  it("is a polite live region with a screen-reader label and skeletons", () => {
    const { container } = render(<RouteFallback />);
    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(screen.getByText("Loading")).toBeTruthy();
    // Two Skeleton blocks use the existing Skeleton component.
    expect(container.querySelectorAll("[data-slot='skeleton'], .animate-pulse").length).toBeGreaterThanOrEqual(2);
  });
});
