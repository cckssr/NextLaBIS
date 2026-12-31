import { describe, expect, it } from "vitest";

import { getKindPropertiesMock, getSearchPageDataMock } from "../mockProvider";
import { EMPTY_SEARCH } from "../searchQuery";
import {
  comparisonLabel,
  comparisonsOf,
  describeValues,
  withComparison,
  withField,
} from "./comparisons";
import {
  checkQuery,
  FIRST_CONDITION,
  NEW_CONDITION,
  newGroup,
  replaceAt,
} from "./editQuery";
import { groupFields, typesIn, withProperties } from "./fieldList";
import { formatQuery, parseQuery } from "./queryText";
import { EMPTY_GROUP, type Condition } from "./queryTree";

const treeOf = (where: string) => parseQuery(where).query ?? expect.fail(where);
const properties = getKindPropertiesMock("OBJECT");
const { advanced } = getSearchPageDataMock({ ...EMPTY_SEARCH, where: "" });
const fieldsOf = (kind: "OBJECT" | "COLLECTION" | "DATASET") =>
  withProperties(advanced?.fields[kind] ?? [], properties);
const field = (id: string) =>
  fieldsOf("OBJECT").find((f) => f.id === id) ?? expect.fail(id);
const SIZE = "p.QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM";

describe("changes to the tree", () => {
  const tree = treeOf("code is A and (code is B or code is C)");

  it("replaces and removes a node anywhere", () => {
    const [other] = treeOf("name is D").items;
    expect(formatQuery(replaceAt(tree, [1, 0], other))).toBe(
      "code is A and (name is D or code is C)",
    );
    expect(formatQuery(replaceAt(tree, [0], null))).toBe(
      "(code is B or code is C)",
    );
  });

  it("starts a group in the other mode", () => {
    expect(newGroup("all").combine).toBe("any");
    expect(newGroup("any").combine).toBe("all");
    expect(newGroup("all", "parent").combine).toBe("all");
  });
});

describe("a condition that is changed", () => {
  const condition = (where: string) => treeOf(where).items[0] as Condition;

  it.each([
    [`${SIZE} between 2 and 6`, ">", ["2"]],
    [`${SIZE} between 2 and 6`, "is", ["2", "6"]],
    [`${SIZE} > 2`, "between", ["2", ""]],
    [`${SIZE} > 2`, "empty", []],
    ["created > 2026-01-01", "last", ["", "day"]],
    ["created last 3 day", "between", ["", ""]],
  ] as const)("%s to %s keeps %j", (where, operator, values) => {
    const old = condition(where);
    const next = withComparison(field(old.field), old, {
      operator,
      isNot: false,
    });
    expect(next).toMatchObject({ operator, values });
  });

  it("keeps a text for another field", () => {
    const old = condition("code starts QD");
    expect(withField(field("name"), old)).toEqual({ ...old, field: "name" });
    expect(withField(field("created"), old)).toMatchObject({
      operator: "between",
      values: ["", ""],
    });
  });

  it("offers a comparison that only the address has", () => {
    const current = { operator: "<", isNot: true } as const;
    expect(comparisonsOf(field(SIZE), current)[0]).toEqual(current);
  });

  it("has a name for every comparison, each one once", () => {
    for (const f of fieldsOf("OBJECT")) {
      const labels = comparisonsOf(f, FIRST_CONDITION)
        .filter(({ operator }) => f.form === "text" || operator !== "contains")
        .map((comparison) => comparisonLabel(f, comparison));
      expect(new Set(labels).size).toBe(labels.length);
      expect(labels.join()).not.toMatch(/undefined|not:/);
    }
  });

  it("is described with labels", () => {
    const [{ value, label }] =
      field("p.QUANTUM_DOT_SAMPLE.CORE_MATERIAL").choices ?? [];
    expect(
      describeValues(field("p.QUANTUM_DOT_SAMPLE.CORE_MATERIAL"), {
        ...NEW_CONDITION,
        operator: "is",
        values: [value, "GONE"],
      }),
    ).toBe(`${label} or GONE`);
  });
});

describe("what was entered", () => {
  const check = (where: string) => {
    const { tree, mistakes } = checkQuery("OBJECT", treeOf(where), fieldsOf);
    return { where: formatQuery(tree), mistakes };
  };

  it("is written as the server reads it", () => {
    expect(
      check(
        `${SIZE} between "2,5" and " 6 " and created > 30.09.2026 and code is " A "`,
      ),
    ).toEqual({
      where: `${SIZE} between 2.5 and 6 and created > 2026-09-30 and code is A`,
      mistakes: {},
    });
  });

  it.each([
    ['code is A and (name contains "")', "1.0", "Enter a value"],
    [`${SIZE} > big`, "0", "Enter a number"],
    [`${SIZE} between 6 and 2`, "0", "The second value is less than the first"],
    ["created > soon", "0", "Enter a day, e.g. 2026-02-12"],
    ["created last few day", "0", "Enter a whole number"],
    ["p.GONE is 1", "0", "These results do not have this field"],
    [
      "not (parent (code is A))",
      "0",
      "openBIS cannot search for this in “none of these”",
    ],
    ["object (code is A)", "0", "There is no object for these results"],
  ])("%s: at %s, %s", (where, place, mistake) => {
    expect(check(where).mistakes).toEqual({ [place]: mistake });
  });

  it("leaves out what is not filled in at all", () => {
    const tree = {
      ...EMPTY_GROUP,
      items: [NEW_CONDITION, newGroup("all"), ...treeOf("code is A").items],
    };
    const checked = checkQuery("OBJECT", tree, fieldsOf);
    expect(formatQuery(checked.tree)).toBe("code is A");
    expect(checked.mistakes).toEqual({});
  });
});

it("does not check what is switched off", () => {
  const tree = {
    ...EMPTY_GROUP,
    items: [{ ...FIRST_CONDITION, isOff: true }, ...treeOf("code is A").items],
  };
  const checked = checkQuery("OBJECT", tree, fieldsOf);
  expect(checked.mistakes).toEqual({});
  const text = formatQuery(checked.tree);
  expect(text).toBe('off (any contains "") and code is A');
  expect(parseQuery(text).query).toEqual(checked.tree);
});

describe("the list of fields", () => {
  it("has the properties of the chosen types first", () => {
    const types = typesIn(
      treeOf("type is QUANTUM_DOT_SAMPLE and parent (type is CHEMICAL)"),
    );
    expect(types).toEqual(["QUANTUM_DOT_SAMPLE"]);
    const groups = groupFields(fieldsOf("OBJECT"), properties, types);
    expect(groups.map(({ group }) => group)).toEqual([
      "General",
      "Properties of QUANTUM_DOT_SAMPLE",
      "Other properties",
    ]);
    const ids = groups.flatMap(({ fields }) => fields.map(({ id }) => id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(fieldsOf("OBJECT").length);
  });

  it("has all properties together without a type", () => {
    const groups = groupFields(fieldsOf("OBJECT"), properties, []);
    expect(groups.map(({ group }) => group)).toEqual(["General", "Properties"]);
  });
});
