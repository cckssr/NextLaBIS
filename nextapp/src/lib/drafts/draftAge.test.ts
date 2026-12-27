import { expect, it } from "vitest";

import { DRAFT_MAX_AGE_MS, isExpiredDraft } from "./draftAge";

const NOW = Date.parse("2026-03-01T12:00:00Z");

it("expires a draft by age only, whatever its version", () => {
  const old = { version: 99, savedAt: NOW - DRAFT_MAX_AGE_MS - 1 };
  expect(isExpiredDraft(old, NOW)).toBe(true);
  expect(isExpiredDraft({ ...old, savedAt: NOW }, NOW)).toBe(false);
  expect(isExpiredDraft("unknown", NOW)).toBe(false);
});
