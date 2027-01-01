import { expect, it } from "vitest";

import { OpenbisError } from "@/lib/openbis/OpenbisError";
import { formatLogEntry, type LogEntry } from "./formatLogEntry";

const time = new Date("2026-03-01T12:00:00Z");

/** The entry as a log tool reads it. */
const read = (entry: Omit<LogEntry, "time">) =>
  JSON.parse(formatLogEntry({ time, ...entry }));

it("leaves out what is missing", () => {
  expect(read({ level: "info", message: "Server started" })).toEqual({
    time: "2026-03-01T12:00:00.000Z",
    level: "info",
    message: "Server started",
  });
});

it("stays on one line, also with a stack", () => {
  const error = new Error("first\nsecond");
  const line = formatLogEntry({ time, level: "error", message: "x", error });
  expect(line).not.toContain("\n");
  expect(JSON.parse(line).error.stack).toContain("formatLogEntry.test");
});

it("names the category, the error code, and the causes", () => {
  const refused = Object.assign(new Error(""), { code: "ECONNREFUSED" });
  const error = Object.assign(
    new OpenbisError("server", "openBIS did not answer getSamples", {
      cause: new TypeError("fetch failed", { cause: refused }),
    }),
    { digest: "123" },
  );
  expect(read({ level: "error", message: "x", error }).error).toMatchObject({
    name: "OpenbisError",
    message: "openBIS did not answer getSamples",
    category: "server",
    digest: "123",
    cause: { name: "TypeError", cause: { code: "ECONNREFUSED" } },
  });
});

it("logs no other fields of an error", () => {
  const error = Object.assign(new Error("x"), { headers: { cookie: "abc" } });
  const line = formatLogEntry({ time, level: "error", message: "x", error });
  expect(line).not.toContain("abc");
});

it("ends with an error that is its own cause", () => {
  const error = new Error("loop");
  error.cause = error;
  expect(() => read({ level: "error", message: "x", error })).not.toThrow();
});

it("takes anything that was thrown", () => {
  const { error } = read({ level: "error", message: "x", error: "text" });
  expect(error).toEqual({ message: "text" });
});
