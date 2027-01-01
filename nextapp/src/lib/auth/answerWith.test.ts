import { redirect } from "next/navigation";
import { afterEach, expect, it, vi } from "vitest";

import { readErrorCode } from "@/lib/logging/errorCode";
import { OpenbisError } from "@/lib/openbis/OpenbisError";
import { answerWith } from "./answerWith";

afterEach(() => vi.restoreAllMocks());

it("answers with JSON that nobody may store", async () => {
  const answer = await answerWith(async () => ({ total: 1 }));
  expect(answer.status).toBe(200);
  expect(answer.headers.get("Cache-Control")).toBe("no-store");
  expect(await answer.json()).toEqual({ total: 1 });
});

it.each([
  ["permission", 403],
  ["server", 502],
] as const)(
  "answers a %s error with %i and no text",
  async (category, status) => {
    const log = vi.spyOn(console, "error").mockReturnValue();
    const answer = await answerWith(() =>
      Promise.reject(new OpenbisError(category, "internal details")),
    );
    expect(answer.status).toBe(status);
    expect(await answer.text()).toBe("");
    // The code leads to the entry in the log.
    const digest = readErrorCode(answer);
    expect(digest).toMatch(/^[0-9a-f]{8}$/);
    expect(log.mock.calls[0]).toContainEqual(
      expect.objectContaining({ digest }),
    );
  },
);

it("answers an expired session without a code and a log entry", async () => {
  const log = vi.spyOn(console, "error").mockReturnValue();
  const answer = await answerWith(() =>
    Promise.reject(new OpenbisError("session", "expired")),
  );
  expect(answer.status).toBe(401);
  expect(readErrorCode(answer)).toBeUndefined();
  expect(log).not.toHaveBeenCalled();
});

it("answers any other error with 500 and a code", async () => {
  vi.spyOn(console, "error").mockReturnValue();
  const answer = await answerWith(() => Promise.reject(new Error("bug")));
  expect(answer.status).toBe(500);
  expect(readErrorCode(answer)).toBeDefined();
});

it("leaves a redirect to Next.js", async () => {
  await expect(
    answerWith(async () => redirect("/login")),
  ).rejects.toMatchObject({ digest: expect.stringContaining("/login") });
});
