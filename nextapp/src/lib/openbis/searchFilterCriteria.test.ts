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

  /** Text would do, but openBIS can mix up several that it reads at once. */
  it("name dates as instants, not as text", () => {
    expect(criteriaOf("DATE", DAY)).toContain(
      `"value":${Date.parse("2026-02-12T10:00:00Z")}`,
    );
    const timestamp = criteriaOf("TIMESTAMP", DAY);
    expect(timestamp).toContain(
      `"value":${Date.parse("2026-02-11T23:00:00Z")}`,
    );
    expect(timestamp).toContain(
      `"value":${Date.parse("2026-02-12T22:59:59.999Z")}`,
    );
    expect(timestamp).not.toContain('"2026-');
  });

  it("accept the last day there is", () => {
    const last: FilterCondition = {
      form: "days",
      range: { from: null, to: "9999-12-31" },
    };
    const filters = [common("created", last)];
    expect(
      JSON.stringify(toFilterCriteria("OBJECT", filters, "America/New_York")),
    ).toMatch(/"value":\d+/);
  });

  it("send no wildcard of the user", () => {
    const text = criteriaOf("VARCHAR", { form: "text", text: "a*b?c\\d" });
    expect(text).toContain(JSON.stringify("a\\*b\\?c?d"));
  });
});

describe("an excluded filter", () => {
  const tags = common("tag", { form: "choice", values: ["a", "b"] });
  const criteriaOf = (kind: "OBJECT" | "COLLECTION", filter: ActiveFilter) =>
    toFilterCriteria(kind, [{ ...filter, isExcluded: true }], "UTC");

  // openBIS ignores that a search is negated if it has another one in it.
  it("has a search of its own for each choice", () => {
    expect(criteriaOf("OBJECT", tags)).toMatchObject([
      {
        negated: true,
        criteria: [{ criteria: [{ fieldValue: { value: "a" } }] }],
      },
      {
        negated: true,
        criteria: [{ criteria: [{ fieldValue: { value: "b" } }] }],
      },
    ]);
  });

  it("negates both ends of a range together", () => {
    const [negated, ...others] =
      criteriaOf("OBJECT", property("DATE", DAY)) ?? [];
    expect(others).toEqual([]);
    expect(negated).toMatchObject({ negated: true, operator: "AND" });
    expect((negated as { criteria: unknown[] }).criteria).toHaveLength(2);
  });

  it("leaves everything if nothing of the kind can match", () => {
    expect(
      criteriaOf("COLLECTION", common("in", choice("/collection/1"))),
    ).toEqual([]);
  });
});
