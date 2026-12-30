import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";

const URL_ = "https://abcdefgh.supabase.co";

/** The app's own client and signOut, built fresh over whatever is stored. */
async function load() {
  vi.resetModules();
  const { supabase, authStorageKey } = await import("@/lib/supabase");
  const { signOut } = await import("@/features/auth/api");
  return { supabase, authStorageKey, signOut };
}

function storeSession(expiresAt: number) {
  localStorage.setItem(
    "sb-abcdefgh-auth-token",
    JSON.stringify({
      access_token: "a.b.c",
      refresh_token: "r",
      token_type: "bearer",
      expires_in: 3600,
      expires_at: expiresAt,
      user: { id: "user-1" },
    }),
  );
}

const now = () => Math.floor(Date.now() / 1000);

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", URL_);
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon-key");
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("signOut (R26)", () => {
  it("stores the session under supabase-js's own default key", async () => {
    const { authStorageKey } = await load();
    const plain = createClient(URL_, "anon-key") as unknown as { storageKey: string };
    expect(authStorageKey).toBe(plain.storageKey);
  });

  it("signs out offline with an expired session", async () => {
    storeSession(now() - 60);
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const { supabase, authStorageKey, signOut } = await load();
    const events: string[] = [];
    supabase.auth.onAuthStateChange((event) => void events.push(event));

    await expect(signOut()).resolves.toBeUndefined();

    expect(localStorage.getItem(authStorageKey)).toBeNull();
    expect(events).toContain("SIGNED_OUT");
    await supabase.auth.stopAutoRefresh();
  }, 90_000);

  it("signs out when the browser says online but the server cannot be reached", async () => {
    vi.useFakeTimers();
    storeSession(now() - 60);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const { supabase, authStorageKey, signOut } = await load();

    const done = expect(signOut()).resolves.toBeUndefined();
    await vi.advanceTimersByTimeAsync(120_000); // supabase-js retries the refresh first
    await done;

    expect(localStorage.getItem(authStorageKey)).toBeNull();
    await supabase.auth.stopAutoRefresh();
  });

  it("calls the server once when online", async () => {
    storeSession(now() + 3600);
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetch);
    const { supabase, authStorageKey, signOut } = await load();

    await signOut();

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(authStorageKey)).toBeNull();
    await supabase.auth.stopAutoRefresh();
  });
});
