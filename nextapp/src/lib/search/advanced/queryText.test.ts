import { describe, expect, it } from "vitest";

import { formatQuery, parseQuery } from "./queryText";
import type { Condition, QueryGroup } from "./queryTree";

const where = (
  field: string,
  operator: Condition["operator"],
  ...values: string[]
): Condition => ({ type: "condition", field, operator, isNot: false, values });
const not = (condition: Condition): Condition => ({
  ...condition,
  isNot: true,
});
const group = (
  combine: QueryGroup["combine"],
  ...items: QueryGroup["items"]
): QueryGroup => ({ type: "group", combine, items });

const A = where("code", "is", "A");
const B = where("code", "starts", "B");
const C = where("p.$NAME", "empty");

describe("the text of a search", () => {
  it.each<[string, QueryGroup]>([
    ["", group("all")],
    ["code is A", group("all", A)],
    ["code is A and code starts B", group("all", A, B)],
    ["code is A or code starts B", group("any", A, B)],
    ["not (code is A or code starts B)", group("none", A, B)],
    [
      "code is A and (code starts B or p.$NAME is empty)",
      group("all", A, group("any", B, C)),
    ],
    [
      "code is A or not (code starts B or p.$NAME is empty)",
      group("any", A, group("none", B, C)),
    ],
    [
      "parent (code is A and parent (code starts B)) and code is A",
      group(
        "all",
        {
          ...group("all", A, { ...group("all", B), relation: "parent" }),
          relation: "parent",
        },
        A,
      ),
    ],
    [
      "collection (code is A or code starts B)",
      group("all", { ...group("any", A, B), relation: "collection" }),
    ],
    ["code is A and off (code is A)", group("all", A, { ...A, isOff: true })],
    [
      "off ((code is A or code is A)) and off (parent (code is A))",
      group(
        "all",
        { ...group("any", A, A), isOff: true },
        { ...group("all", A), relation: "parent", isOff: true },
      ),
    ],
    [
      "parent () and code is A",
      group("all", { ...group("all"), relation: "parent" }, A),
    ],
    [
      "type in (A, B) and type not in (C, D) and type is not E",
      group(
        "all",
        where("type", "is", "A", "B"),
        not(where("type", "is", "C", "D")),
        not(where("type", "is", "E")),
      ),
    ],
    [
      "p.N between -2.5 and 1e3 and p.N not >= 4 and p.N is not empty",
      group(
        "all",
        where("p.N", "between", "-2.5", "1e3"),
        not(where("p.N", ">=", "4")),
        not(where("p.N", "empty")),
      ),
    ],
    [
      "created last 30 day and modified this week and by is @me",
      group(
        "all",
        where("created", "last", "30", "day"),
        where("modified", "this", "week"),
        where("by", "is", "@me"),
      ),
    ],
  ])("%s", (text, query) => {
    expect(formatQuery(query)).toBe(text);
    expect(parseQuery(text)).toEqual({ query });
  });

  it.each([
    "two words",
    'the "best" one',
    "C:\\data\\",
    "a,b (c) <d> =",
    "and",
    "EMPTY",
    "日本語 🧪",
    "",
  ])("keeps the value %j", (value) => {
    const query = group("all", where("any", "contains", value));
    expect(parseQuery(formatQuery(query))).toEqual({ query });
  });

  it("reads what a user types", () => {
    const { query } = parseQuery(
      '  code is A OR code starts "B" AND p.$NAME IS EMPTY ',
    );
    expect(query).toEqual(group("any", A, group("all", B, C)));
    expect(parseQuery("not (code is A and code starts B)").query).toEqual(
      group("none", group("all", A, B)),
    );
  });

  it.each([
    ["code", /comparison at the end/],
    ["code is", /value at the end/],
    ["code is A code", /and, or instead of “code”/],
    ["(code is A", /\) at the end/],
    ["code is A)", /instead of “\)”/],
    ["code near A", /comparison instead of “near”/],
    ['code is "A', /makes no sense/],
    ["code = A", /makes no sense/],
    ["and code is A", /field instead of “and”/],
    [`${"(".repeat(9)}code is A${")".repeat(9)}`, /groups in each other/],
    [Array(21).fill("code is A").join(" or "), /more than 20 conditions/],
    ["x".repeat(5000), /too long/],
  ])("says what is wrong with %s", (text, error) => {
    expect(parseQuery(text)).toEqual({
      query: null,
      error: expect.stringMatching(error),
    });
  });
});
