import { afterEach, expect, it, vi } from "vitest";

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
  ["session", 401],
  ["permission", 403],
  ["server", 502],
] as const)(
  "answers a %s error with %i and no text",
  async (category, status) => {
    vi.spyOn(console, "error").mockReturnValue();
    const answer = await answerWith(() =>
      Promise.reject(new OpenbisError(category, "internal details")),
    );
    expect(answer.status).toBe(status);
    expect(await answer.text()).toBe("");
  },
);

it("leaves other errors to Next.js", async () => {
  const error = new Error("bug");
  await expect(answerWith(() => Promise.reject(error))).rejects.toBe(error);
});
