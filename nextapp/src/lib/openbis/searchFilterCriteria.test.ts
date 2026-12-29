import { describe, expect, it } from "vitest";

import type { PropertyDataType } from "@/lib/properties/model";
import type { ActiveFilter, FilterCondition } from "@/lib/search/searchFilters";
import { SEARCH_KINDS } from "@/lib/search/searchQuery";
import { toFilterCriteria } from "./searchFilterCriteria";

const common = (id: string, condition: FilterCondition): ActiveFilter => ({
  field: { id, label: id, form: condition.form },
  condition,
});
const choice = (value: string): FilterCondition => ({
  form: "choice",
  values: [value],
});
const property = (
  dataType: PropertyDataType,
  condition: FilterCondition,
): ActiveFilter => ({
  field: {
    id: "p.CODE",
    label: "Code",
    form: condition.form,
    propertyType: { code: "CODE", label: "Code", dataType },
  },
  condition,
});
const DAY: FilterCondition = {
  form: "days",
  range: { from: "2026-02-12", to: "2026-02-12" },
};

/** What openBIS cannot search for in these kinds; it would fail. */
describe("a filter that a kind does not have", () => {
  it.each([
    ["type", choice("A"), ["PROJECT", "SPACE"]],
    ["tag", choice("a"), ["PROJECT", "SPACE"]],
    ["modified", DAY, ["SPACE"]],
    ["changedBy", choice("me"), ["SPACE"]],
    ["created", DAY, []],
    ["by", choice("me"), []],
    ["in", choice("/space/LAB"), ["SPACE"]],
    ["in", choice("/project/1"), ["PROJECT", "SPACE"]],
    ["in", choice("/collection/1"), ["COLLECTION", "PROJECT", "SPACE"]],
    ["in", choice("/object/1"), SEARCH_KINDS],
  ])("%s %j: %j", (id, condition, missing) => {
    const without = SEARCH_KINDS.filter(
      (kind) => toFilterCriteria(kind, [common(id, condition)], "UTC") === null,
    );
    expect(without).toEqual(missing);
  });
});

describe("the criteria of a property", () => {
  const criteriaOf = (...args: Parameters<typeof property>) =>
    JSON.stringify(
      toFilterCriteria("OBJECT", [property(...args)], "Europe/Berlin"),
    );

  it("have a time zone only for a TIMESTAMP", () => {
    expect(criteriaOf("DATE", DAY)).not.toContain("timeZone");
    expect(criteriaOf("DATE", DAY)).toContain('"2026-02-12"');
    const timestamp = criteriaOf("TIMESTAMP", DAY);
    expect(timestamp).toContain("timeZone");
    expect(timestamp).toContain('"2026-02-11 23:00:00"');
    expect(timestamp).toContain('"2026-02-12 22:59:59"');
  });

  it("send no wildcard of the user", () => {
    const text = criteriaOf("VARCHAR", { form: "text", text: "a*b?c\\d" });
    expect(text).toContain(JSON.stringify("a\\*b\\?c?d"));
  });
});
