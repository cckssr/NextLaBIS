import { expect, it } from "vitest";

import { getTokenState, parseNewToken } from "./accessToken";
import {
  createAccessTokenMock,
  getAccessTokensMock,
  revokeAccessTokenMock,
} from "./mockProvider";

const DAY = 86_400_000;

it("warns before a token expires", () => {
  const now = new Date("2026-03-01T12:00:00Z");
  const after = (days: number) => new Date(now.getTime() + days * DAY);
  expect(getTokenState(after(6), now, 5 * DAY)).toBe("valid");
  expect(getTokenState(after(5), now, 5 * DAY)).toBe("expiresSoon");
  expect(getTokenState(now, now, 5 * DAY)).toBe("expired");
});

it("accepts only a name and an end in the future", () => {
  const validTo = new Date(Date.now() + DAY).toISOString();
  expect(parseNewToken({ name: " Script ", validTo })).toEqual({
    name: "Script",
    validTo: new Date(validTo),
  });
  for (const body of [
    null,
    "text",
    { name: " ", validTo },
    { name: "Script" },
    { name: "Script", validTo: "tomorrow" },
    { name: "Script", validTo: "2020-01-01T00:00:00Z" },
  ])
    expect(parseNewToken(body)).toBeNull();
});

it("keeps the mock tokens without their secret, and cuts the validity", () => {
  const before = getAccessTokensMock().tokens.length;
  const result = createAccessTokenMock({
    name: "Script",
    validTo: new Date(Date.now() + 400 * DAY),
  });
  if (!result.ok) throw new Error(result.formError);
  const { tokens, maxValidity } = getAccessTokensMock();
  expect(tokens).toHaveLength(before + 1);
  expect(tokens[0]).toMatchObject({ name: "Script", isOwn: true });
  expect(tokens[0].validTo.getTime()).toBeLessThanOrEqual(
    Date.now() + maxValidity,
  );
  expect(JSON.stringify(tokens)).not.toContain(result.secret);

  expect(revokeAccessTokenMock(tokens[0].id)).toEqual({ ok: true });
  expect(getAccessTokensMock().tokens).toHaveLength(before);
  expect(revokeAccessTokenMock(tokens[0].id).ok).toBe(false);
});
