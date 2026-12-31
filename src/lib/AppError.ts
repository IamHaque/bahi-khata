export type AppErrorCode =
  | "forbidden"
  | "network"
  | "validation"
  | "notFound"
  | "conflict"
  | "unknown";

export class AppError extends Error {
  readonly code: AppErrorCode;
  /** True only when the database itself replied, so nothing was written. */
  readonly answered: boolean;
  /** The Postgres or PostgREST code, when the database sent one. */
  readonly dbCode?: string;

  constructor(
    code: AppErrorCode,
    message: string,
    options?: { answered?: boolean; dbCode?: string },
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.answered = options?.answered ?? false;
    this.dbCode = options?.dbCode;
  }
}

/** A code from Postgres or PostgREST means the database replied... */
export const REPLY_CODE = /^(?:[0-9A-Z]{5}|PGRST\d{3})$/;
/** ...except the ones that mean its own connection broke. */
const BROKEN_CONNECTION = /^(?:08|57P|PGRST00)/;
/** postgrest-js turns a failed fetch into a plain object with no code. */
const NETWORK_TEXT =
  /^(?:TypeError|AbortError|TimeoutError|FetchError|NetworkError)\b|failed to fetch|networkerror|load failed|timed? ?out|\babort/i;

/** The refusal for a change made offline: nothing was sent. */
export const OFFLINE_MESSAGE =
  "You are offline. Nothing was saved. Check your connection and try again.";
const NETWORK_MESSAGE = "Network error. Check your connection and try again.";

interface SupabaseLikeError {
  name?: string;
  code?: string;
  message?: string;
}

export function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;

  if (err instanceof TypeError) {
    return new AppError("network", NETWORK_MESSAGE);
  }

  if (typeof err === "object" && err !== null) {
    const { name, code, message } = err as SupabaseLikeError;
    const text = typeof message === "string" ? message : "";
    const sqlstate = typeof code === "string" ? code : "";
    const dbCode = REPLY_CODE.test(sqlstate) ? sqlstate : undefined;
    const answered = dbCode !== undefined && !BROKEN_CONNECTION.test(dbCode);
    const appError = (kind: AppErrorCode, userMessage: string) =>
      new AppError(kind, userMessage, { answered, dbCode });

    if (!sqlstate && (NETWORK_TEXT.test(text) || NETWORK_TEXT.test(String(name)))) {
      return appError("network", NETWORK_MESSAGE);
    }

    if (sqlstate === "42501" || /row-level security/i.test(text)) {
      return appError(
        "forbidden",
        "You do not have permission to do this.",
      );
    }
    if (sqlstate === "23505") {
      return appError(
        "validation",
        "A record with these details already exists.",
      );
    }
    if (sqlstate === "23503") {
      return appError(
        "validation",
        "This record references something that does not exist.",
      );
    }
    // S-51: the v3 functions raise these with user-safe messages, so the
    // database text is shown verbatim. 22001 must be matched before the
    // generic 22*/23* fallback below, which would drop the message.
    if (sqlstate === "22001") {
      return appError("validation", message || "Some of the information entered is not valid.");
    }
    if (sqlstate === "P0002") {
      return appError(
        "notFound",
        message || "That item no longer exists.",
      );
    }
    if (sqlstate === "55000") {
      return appError("conflict", message || "That change conflicts with the current state.");
    }
    if (sqlstate.startsWith("22") || sqlstate.startsWith("23")) {
      return appError(
        "validation",
        "Some of the information entered is not valid.",
      );
    }
    if (sqlstate.startsWith("PGRST")) {
      return appError(
        "unknown",
        "Could not complete the request. Please try again.",
      );
    }
    return appError("unknown", "Something went wrong. Please try again.");
  }

  return new AppError("unknown", "Something went wrong. Please try again.");
}
