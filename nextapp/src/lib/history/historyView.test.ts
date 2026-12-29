import { expect, it } from "vitest";

import {
  DEFAULT_HISTORY_VIEW,
  parseHistoryView,
  parsePastValues,
  parseStateTime,
  pastValuesHref,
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

it("leads to earlier values", () => {
  const time = 1_705_393_140_000;
  const ref = { codes: ["$NAME", "NOTES"], time };
  const url = new URL(pastValuesHref("OBJECT", "1-2", ref), "http://localhost");
  expect(url.pathname).toBe("/object/1-2");
  const at = url.searchParams.get("at") ?? "";
  expect(parsePastValues({ use: url.searchParams.getAll("use"), at })).toEqual(
    ref,
  );
  expect(parsePastValues({ use: "$NAME", at })).toEqual({
    codes: ["$NAME"],
    time,
  });
  expect(parsePastValues({ use: "$NAME", at: "yesterday" })).toBeNull();
  expect(parsePastValues({})).toBeNull();
});

it("reads only whole milliseconds as time", () => {
  expect(parseStateTime("1705393140000")).toBe(1_705_393_140_000);
  for (const text of ["", "-1", "1.5", "1e9", "9".repeat(20)])
    expect(parseStateTime(text)).toBeNull();
});
