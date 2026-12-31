import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { renderApp } from "@/test/app-render";
import { ProtectedRoute } from "@/components/ProtectedRoute";

const preload = vi.fn();

const session = { user: { email: "ollie@example.com" } } as unknown as Session;

function renderGuarded(current: Session | null) {
  return renderApp(
    <Routes>
      <Route path="/login" element={<p>login page</p>} />
      <Route element={<ProtectedRoute preload={preload} />}>
        <Route path="/" element={<p>private page</p>} />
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

  it("swallows a failed fetch", async () => {
    preload.mockRejectedValue(new Error("offline"));
    renderGuarded(session);
    await screen.findByText("private page");
    await waitFor(() => expect(preload).toHaveBeenCalled());
  });
});
