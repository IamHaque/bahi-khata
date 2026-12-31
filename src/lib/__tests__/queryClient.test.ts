import { afterEach, describe, expect, it, vi } from "vitest";
import { onlineManager, type MutationOptions } from "@tanstack/react-query";
import { toAppError } from "@/lib/AppError";
import { createAppQueryClient } from "@/lib/queryClient";

vi.mock("@/lib/supabase", () => ({ supabase: {} }));

function run(mutationFn: MutationOptions["mutationFn"]) {
  const client = createAppQueryClient();
  return client.getMutationCache().build(client, { mutationFn: mutationFn! }).execute(undefined);
}

afterEach(() => {
  onlineManager.setOnline(true);
  vi.restoreAllMocks();
});

describe("mutations and the network (R20)", () => {
  it("sends nothing while offline, not even after reconnecting", async () => {
    const mutationFn = vi.fn(async () => "saved");
    onlineManager.setOnline(false);

    await expect(run(mutationFn)).rejects.toMatchObject({
      code: "network",
      message: "You are offline. Nothing was saved. Check your connection and try again.",
    });
    onlineManager.setOnline(true);
    expect(mutationFn).not.toHaveBeenCalled();
  });

  it("sends nothing when the app was opened offline", async () => {
    // onlineManager starts as online until the browser fires an event.
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const mutationFn = vi.fn(async () => "saved");

    await expect(run(mutationFn)).rejects.toMatchObject({ code: "network" });
    expect(mutationFn).not.toHaveBeenCalled();
  });

  it("runs while online", async () => {
    await expect(run(async () => "saved")).resolves.toBe("saved");
  });

  it("keeps today's network error when the request itself fails", async () => {
    const error = await run(async () => {
      throw new TypeError("Failed to fetch");
    }).catch((e: unknown) => e);
    expect(toAppError(error).message).toBe("Network error. Check your connection and try again.");
  });
});
