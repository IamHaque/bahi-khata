import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The privacy boundary: these tests read exactly what would leave the browser.

const DSN = "https://abc@o1.ingest.sentry.io/42";
const fetchMock = vi.fn();
let addListener: ReturnType<typeof vi.spyOn>;
let listeners: [string, EventListenerOrEventListenerObject][];

beforeEach(() => {
  vi.resetModules();
  listeners = [];
  addListener = vi.spyOn(window, "addEventListener").mockImplementation((type, listener) => {
    listeners.push([type, listener]);
  });
  fetchMock.mockReset().mockResolvedValue(new Response());
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.pushState({}, "", "/");
});

// AppError is re-imported with the module so `instanceof` sees the same class.
async function load(dsn: string | undefined = DSN) {
  const errors = await import("@/lib/AppError");
  const reporting = await import("@/lib/errorReporting");
  reporting.startErrorReporting(dsn);
  return { ...reporting, ...errors };
}

function sent(call = 0) {
  const body = fetchMock.mock.calls[call]![1].body as string;
  const lines = body.split("\n");
  return { body, lines, event: JSON.parse(lines[2]!) };
}

function errorAt(line: number) {
  const error = new Error("x");
  error.stack = `Error: x\n    at f (${window.location.origin}/assets/index-abc.js:${line}:1)`;
  return error;
}

describe("error reporting is off without a usable DSN (R1)", () => {
  it.each([
    undefined,
    "",
    "nonsense",
    "http://abc@o1.ingest.sentry.io/42",
    "https://o1.ingest.sentry.io/42",
    "https://abc@o1.ingest.sentry.io/",
  ])("does nothing for %s", async (dsn) => {
    const { startErrorReporting, reportError } = await load("");
    startErrorReporting(dsn);
    reportError(new Error("x"), "window");

    expect(addListener).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("what a report holds (R3, R4)", () => {
  it("sends only the allow list", async () => {
    window.history.pushState({}, "", "/b/biz-1/customers/cust-9?q=Asha");
    const origin = window.location.origin;
    const error = new TypeError("Asha 9876543210 owes 1500");
    error.stack = [
      "TypeError: Asha 9876543210 owes 1500",
      `    at Asha (${origin}/assets/index-abc.js:3:14)`,
      "    at run (chrome-extension://abcdef/content.js:1:2)",
      `    at ${origin}/b/biz-1/customers/cust-9:5:6`,
    ].join("\n");
    const { reportError } = await load();

    reportError(error, "window");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://o1.ingest.sentry.io/api/42/envelope/?sentry_key=abc&sentry_version=7");
    expect(init).toMatchObject({
      method: "POST",
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    expect(init.headers).toBeUndefined();

    const { body, lines, event } = sent();
    for (const secret of ["Asha", "9876543210", "1500", "biz-1", "cust-9"]) {
      expect(body).not.toContain(secret);
    }
    expect(lines).toHaveLength(3);
    expect(JSON.parse(lines[0]!)).toEqual({
      event_id: event.event_id,
      sent_at: expect.any(String),
    });
    expect(JSON.parse(lines[1]!)).toEqual({ type: "event" });
    expect(event).toEqual({
      event_id: expect.stringMatching(/^[0-9a-f]{32}$/),
      timestamp: expect.any(Number),
      platform: "javascript",
      level: "error",
      release: expect.stringMatching(/^bahikhata@\d+\.\d+\.\d+$/),
      environment: "test",
      tags: { source: "window", route: "/b/:businessId/customers/:customerId" },
      exception: {
        values: [
          {
            type: "TypeError",
            value: "window",
            stacktrace: {
              frames: [{ filename: "/assets/index-abc.js", lineno: 3, colno: 14, in_app: true }],
            },
          },
        ],
      },
    });
  });

  it("reads Firefox and bare Chrome frames, oldest first", async () => {
    const origin = window.location.origin;
    const error = new Error("x");
    error.stack = `inner@${origin}/src/a.ts?t=1:2:3\n    at ${origin}/assets/b.js:4:5\n    at async ${origin}/assets/c.js:1:2`;
    const { reportError } = await load();

    reportError(error, "window");

    expect(sent().event.exception.values[0].stacktrace.frames).toEqual([
      { filename: "/assets/c.js", lineno: 1, colno: 2, in_app: true },
      { filename: "/assets/b.js", lineno: 4, colno: 5, in_app: true },
      { filename: "/src/a.ts", lineno: 2, colno: 3, in_app: true },
    ]);
  });

  it.each([
    ["the usual header", "Error: "],
    ["another name in the header", "Ledger: Error: "],
    ["no name in the header", ""],
  ])("reads no frame out of the message, with %s", async (_, prefix) => {
    const origin = window.location.origin;
    const error = new Error(`owes\n    at ${origin}/assets/Asha.js:1:2\nAsha@${origin}/assets/Asha.js:3:4`);
    error.stack = `${prefix}${error.message}\n    at ${origin}/assets/b.js:4:5`;
    const { reportError } = await load();

    reportError(error, "window");

    expect(sent().body).not.toContain("Asha");
    expect(sent().event.exception.values[0].stacktrace.frames).toEqual([
      { filename: "/assets/b.js", lineno: 4, colno: 5, in_app: true },
    ]);
  });

  it.each(["3", "14", "abc", "f"])(
    "keeps a headerless frame whole when the message is %s",
    async (message) => {
      const error = new Error(message);
      error.stack = `f@${window.location.origin}/assets/index-abc.js:3:14`;
      const { reportError } = await load();

      reportError(error, "window");

      expect(sent().event.exception.values[0].stacktrace.frames).toEqual([
        { filename: "/assets/index-abc.js", lineno: 3, colno: 14, in_app: true },
      ]);
    },
  );

  it("sends nothing of a plain rejection reason", async () => {
    const { reportError } = await load();

    reportError("Asha 98765", "promise");

    const { body, event } = sent();
    expect(body).not.toContain("Asha");
    expect(event.exception.values[0]).toEqual({ type: "Error", value: "promise" });
  });

  it("does not send a custom error name", async () => {
    const error = new Error("x");
    error.name = "Asha";
    const { reportError } = await load();

    reportError(error, "window");

    expect(sent().body).not.toContain("Asha");
    expect(sent().event.exception.values[0].type).toBe("Error");
  });

  it("sends the database code but not its message", async () => {
    const { reportError, toAppError: convert } = await load();

    reportError(convert({ code: "42883", message: "row (Asha) ..." }), "query");

    const { body, event } = sent();
    expect(body).not.toContain("Asha");
    expect(event.exception.values[0]).toMatchObject({
      type: "AppError",
      value: "query unknown 42883",
    });
    expect(event.tags).toMatchObject({ code: "unknown", db_code: "42883" });
  });

  it("takes a database code from a plain object", async () => {
    const { reportError } = await load();

    reportError({ code: "PGRST116", message: "Asha" }, "promise");

    expect(sent().event.exception.values[0].value).toBe("promise PGRST116");
  });
});

describe("what is not reported (R2, R5)", () => {
  it.each(["network", "forbidden", "validation", "notFound", "conflict"] as const)(
    "skips an expected failure: %s",
    async (code) => {
      const { reportError, AppError: Fresh } = await load();

      reportError(new Fresh(code, "x"), "mutation");

      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("sends the same error once", async () => {
    const { reportError } = await load();

    reportError(errorAt(1), "window");
    reportError(errorAt(1), "window");

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("tells apart unknown failures that share their top frame", async () => {
    const { reportError, AppError: Fresh } = await load();
    const from = (line: number) => {
      const error = new Fresh("unknown", "x");
      const app = `${window.location.origin}/assets/index-abc.js`;
      error.stack = `AppError: x\n    at new AppError (${app}:1:1)\n    at f (${app}:${line}:1)`;
      return error;
    };

    reportError(from(2), "query");
    reportError(from(3), "query");

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("sends one error object once, whichever sources report it", async () => {
    const { reportError } = await load();
    const error = errorAt(1);

    reportError(error, "mutation");
    reportError(error, "promise");

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("stops after ten reports", async () => {
    const { reportError } = await load();

    for (let line = 1; line <= 12; line++) reportError(errorAt(line), "window");

    expect(fetchMock).toHaveBeenCalledTimes(10);
  });

  it.each([
    ["rejects", () => fetchMock.mockRejectedValue(new Error("blocked"))],
    [
      "throws",
      () =>
        fetchMock.mockImplementation(() => {
          throw new Error("blocked");
        }),
    ],
  ])("never throws when fetch %s", async (_, arrange) => {
    arrange();
    const { reportError } = await load();

    expect(() => reportError(new Error("x"), "window")).not.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("window listeners", () => {
  function listener(type: string) {
    return listeners.find(([name]) => name === type)![1] as (event: unknown) => void;
  }

  it("are added once, however often reporting starts", async () => {
    const { startErrorReporting } = await load();
    startErrorReporting(DSN);

    expect(listeners.map(([type]) => type)).toEqual(["error", "unhandledrejection"]);
  });

  it("report uncaught errors and rejections, ignoring an event with no error", async () => {
    await load();

    listener("error")({ message: "Script error." });
    expect(fetchMock).not.toHaveBeenCalled();

    listener("error")({ error: new Error("x") });
    listener("unhandledrejection")({ reason: "y" });
    expect(sent(0).event.tags.source).toBe("window");
    expect(sent(1).event.tags.source).toBe("promise");
  });
});
