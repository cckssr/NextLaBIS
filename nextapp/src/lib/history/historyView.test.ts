import { expect, it } from "vitest";

import {
  DEFAULT_HISTORY_VIEW,
  parseHistoryView,
  toHistoryQuery,
} from "./historyView";

const parse = (query: string) =>
  parseHistoryView(Object.fromEntries(new URLSearchParams(query)));

it("reads what it writes", () => {
  const view = {
    hidden: ["datasets", "comments"] as const,
    field: "$NAME",
    personId: "eva",
    limit: 100,
  };
  expect(parse(toHistoryQuery(view))).toEqual(view);
  expect(toHistoryQuery(DEFAULT_HISTORY_VIEW)).toBe("");
});

it("ignores what it does not know", () => {
  expect(parse("hide=x&show=-5&by=")).toEqual(DEFAULT_HISTORY_VIEW);
  expect(parse("show=9999999").limit).toBe(1000);
});
