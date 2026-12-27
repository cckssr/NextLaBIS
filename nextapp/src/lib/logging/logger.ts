import { formatLogEntry, type LogEntry } from "./formatLogEntry";

function write(entry: Omit<LogEntry, "time">) {
  const { level, message, details, error } = entry;
  if (process.env.NODE_ENV === "production") {
    console[level](formatLogEntry({ time: new Date(), ...entry }));
    return;
  }
  // In a terminal, the console shows objects and stacks better than JSON.
  console[level](
    ...[message, details, error].filter((part) => part !== undefined),
  );
}

/**
 * The log of the server: `info` goes to stdout, the others to stderr. For
 * errors that code handles itself; Next.js reports all others to
 * `instrumentation.ts`. See `docs/modules/logging.md`.
 */
export const logger = {
  info: (message: string, details?: LogEntry["details"]) =>
    write({ level: "info", message, details }),
  /** Something went wrong, but the user got what they asked for. */
  warn: (message: string, error?: unknown, details?: LogEntry["details"]) =>
    write({ level: "warn", message, error, details }),
  /** The user did not get what they asked for. */
  error: (message: string, error?: unknown, details?: LogEntry["details"]) =>
    write({ level: "error", message, error, details }),
};
