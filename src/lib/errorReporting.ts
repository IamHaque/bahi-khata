// Error reports to Sentry. This is a privacy boundary: the event is built
// field by field, so only what is listed here can leave the browser. Error
// messages, URLs and ids are never sent; they can quote customer data.
import { matchPath } from "react-router-dom";
import { AppError, REPLY_CODE } from "@/lib/AppError";
import { routePatterns } from "@/lib/paths";
import { version } from "../../package.json";

type Source = "render" | "window" | "promise" | "query" | "mutation";

const ERROR_NAMES = [
  "Error",
  "TypeError",
  "ReferenceError",
  "RangeError",
  "SyntaxError",
  "URIError",
  "EvalError",
  "AppError",
];
const MAX_REPORTS = 10;
/** A Chrome ("at fn (url:1:2)", "at url:1:2") or Firefox ("fn@url:1:2") frame. */
const FRAME = /(?:^\s*at (?:async )?(?:.*\()?|@)(https?:\/\/[^\s()]+):(\d+):(\d+)\)?\s*$/;
const APP_FILE = /^\/(?:assets|src)\//;

let endpoint: string | undefined;
const sent = new Set<string>();
/** One error object can reach two sources (mutation, then promise). */
const reported = new WeakSet<object>();

export function startErrorReporting(dsn: string | undefined): void {
  if (endpoint || !dsn) return;
  let url: URL;
  try {
    url = new URL(dsn);
  } catch {
    return;
  }
  const project = /^\/(\d+)$/.exec(url.pathname)?.[1];
  if (url.protocol !== "https:" || !url.username || !project) return;
  endpoint = `https://${url.host}/api/${project}/envelope/?sentry_key=${url.username}&sentry_version=7`;

  window.addEventListener("error", (event) => {
    if (event.error) reportError(event.error, "window");
  });
  window.addEventListener("unhandledrejection", (event) => {
    reportError(event.reason, "promise");
  });
}

function routeOf(pathname: string): string {
  const match = Object.values(routePatterns).find(
    (pattern) => pattern !== routePatterns.notFound && matchPath(pattern, pathname),
  );
  return match ?? "unknown";
}

function dbCodeOf(error: unknown): string | undefined {
  if (error instanceof AppError) return error.dbCode;
  if (error instanceof Error || typeof error !== "object" || error === null) return undefined;
  const { code } = error as { code?: unknown };
  return typeof code === "string" && REPLY_CODE.test(code) ? code : undefined;
}

/**
 * A Chrome stack starts with the message, which must not be parsed as frames.
 * Firefox and Safari stacks have no header, so a match inside a frame stays.
 */
function withoutHeader(stack: string, message: string): string {
  const start = stack.indexOf(message);
  const end = start + message.length;
  const before = stack.slice(0, start);
  const isHeader =
    start >= 0 &&
    (before === "" || before.endsWith(": ")) &&
    (end === stack.length || stack[end] === "\n");
  return isHeader ? stack.slice(end) : stack;
}

/** File and position in the app's own files, oldest first; no function names. */
function framesOf(error: unknown) {
  if (!(error instanceof Error) || !error.stack) return [];
  return withoutHeader(error.stack, error.message)
    .split("\n")
    .flatMap((line) => {
      const match = FRAME.exec(line);
      if (!match) return [];
      const url = new URL(match[1]!);
      if (url.origin !== window.location.origin || !APP_FILE.test(url.pathname)) return [];
      return [
        { filename: url.pathname, lineno: Number(match[2]), colno: Number(match[3]), in_app: true },
      ];
    })
    .reverse();
}

export function reportError(error: unknown, source: Source): void {
  if (!endpoint) return;
  try {
    // Expected failures (offline, refused, invalid input) are not reported.
    if (error instanceof AppError && error.code !== "unknown") return;
    if (typeof error === "object" && error !== null) {
      if (reported.has(error)) return;
      reported.add(error);
    }

    const name = (error as { name?: unknown } | null | undefined)?.name;
    const type = ERROR_NAMES.find((known) => known === name) ?? "Error";
    const app = error instanceof AppError ? error.code : undefined;
    const db = dbCodeOf(error);
    const value = [source, app, db].filter(Boolean).join(" ");
    const frames = framesOf(error);

    const key = JSON.stringify([type, value, frames]);
    if (sent.has(key) || sent.size >= MAX_REPORTS) return;
    sent.add(key);

    const eventId = crypto.randomUUID().replace(/-/g, "");
    const event = {
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: "javascript",
      level: "error",
      release: `bahikhata@${version}`,
      environment: import.meta.env.MODE,
      tags: {
        source,
        route: routeOf(window.location.pathname),
        ...(app && { code: app }),
        ...(db && { db_code: db }),
      },
      exception: {
        values: [{ type, value, ...(frames.length > 0 && { stacktrace: { frames } }) }],
      },
    };
    const body = [{ event_id: eventId, sent_at: new Date().toISOString() }, { type: "event" }, event]
      .map((line) => JSON.stringify(line))
      .join("\n");

    // A string body with no headers needs no preflight.
    void fetch(endpoint, {
      method: "POST",
      body,
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    }).catch(() => {});
  } catch {
    // Reporting must never break the app.
  }
}
