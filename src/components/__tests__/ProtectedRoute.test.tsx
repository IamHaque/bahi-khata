import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { renderApp } from "@/test/app-render";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { paths } from "@/lib/paths";

const preload = vi.fn();

const session = { user: { email: "ollie@example.com" } } as unknown as Session;

function renderGuarded(
  current: Session | null,
  load: () => Promise<unknown> = preload,
) {
  return renderApp(
    <Routes>
      <Route path={paths.login} element={<p>login page</p>} />
      <Route element={<ProtectedRoute preload={load} />}>
        <Route index element={<p>private page</p>} />
      </Route>
    </Routes>,
    { session: current },
  );
}

// Signing out offline needs the login chunk to be in memory already.
describe("ProtectedRoute preload", () => {
  beforeEach(() => {
    preload.mockReset().mockResolvedValue({});
  });

  it("runs the preload once signed in", async () => {
    renderGuarded(session);
    await screen.findByText("private page");
    await waitFor(() => expect(preload).toHaveBeenCalledTimes(1));
  });

  it("leaves a signed-out visitor to the route's own load", async () => {
    renderGuarded(null);
    await screen.findByText("login page");
    expect(preload).not.toHaveBeenCalled();
  });

  // A plain function: vi.fn would handle the rejection itself.
  it("swallows a failed fetch", async () => {
    let calls = 0;
    const failing = () => {
      calls += 1;
      return Promise.reject(new Error("offline"));
    };
    renderGuarded(session, failing);
    await screen.findByText("private page");
    await waitFor(() => expect(calls).toBeGreaterThan(0));
  });
});
