export type LogLevel = "info" | "warn" | "error";

/** One line of the log. */
export interface LogEntry {
  time: Date;
  level: LogLevel;
  /** What happened, always the same text for the same kind of event. */
  message: string;
  /**
   * What tells this event from others of its kind. Never passwords, session
   * tokens, cookies, or property values.
   */
  details?: Readonly<Record<string, string | number | boolean | undefined>>;
  error?: unknown;
}

/**
 * Fields of an error besides name, message, and stack: the category of an
 * `OpenbisError`, the code of a network error of Node.js, and the error code
 * that Next.js shows to the user. A fixed list, because libraries also attach
 * whole requests to their errors.
 */
const ERROR_FIELDS = ["category", "code", "digest"] as const;

/** How many causes of an error are logged. A cause can point back to itself. */
const MAX_CAUSES = 5;

function describeError(error: unknown, causesLeft = MAX_CAUSES): unknown {
  if (!(error instanceof Error)) return { message: String(error) };
  const fields = error as unknown as Record<string, unknown>;
  return {
    name: error.name,
    message: error.message,
    ...Object.fromEntries(ERROR_FIELDS.map((key) => [key, fields[key]])),
    stack: error.stack,
    cause:
      error.cause !== undefined && causesLeft > 0
        ? describeError(error.cause, causesLeft - 1)
        : undefined,
  };
}

/**
 * Writes an entry as one line of JSON, so that journald and other log tools
 * can filter it. Details cannot replace the fixed fields.
 */
export function formatLogEntry(entry: LogEntry): string {
  const { time, level, message, details, error } = entry;
  return JSON.stringify({
    time: time.toISOString(),
    level,
    message,
    details,
    error: error === undefined ? undefined : describeError(error),
  });
}
