import { describe, expect, it } from "vitest";

import {
  findListError,
  getEntryType,
  getListLayout,
  toListCopyText,
} from "./listProperty";
import { toEntries } from "./listEntries";
import type { PropertyDataType, PropertyTypeDefinition } from "./model";

const type = (
  dataType: PropertyDataType,
  more: Partial<PropertyTypeDefinition> = {},
): PropertyTypeDefinition => ({ code: "P", label: "P", dataType, ...more });

describe("getEntryType", () => {
  it("gives the single type of arrays and multi-value properties", () => {
    expect(getEntryType(type("ARRAY_REAL"))?.dataType).toBe("REAL");
    expect(getEntryType(type("OBJECT", { multiValue: true }))).toMatchObject({
      dataType: "OBJECT",
      multiValue: false,
    });
    expect(getEntryType(type("REAL"))).toBeNull();
  });

  it("gives an array for a multi-value array", () => {
    const entry = getEntryType(type("ARRAY_INTEGER", { multiValue: true }));
    expect(entry?.dataType).toBe("ARRAY_INTEGER");
    expect(entry && getEntryType(entry)?.dataType).toBe("INTEGER");
  });
});

it("reads the entries of a list", () => {
  expect(toEntries([1, 2])).toEqual([1, 2]);
  expect(toEntries("a")).toEqual(["a"]);
  for (const unset of [undefined, null, "", []])
    expect(toEntries(unset)).toEqual([]);
});

it("puts the numbers of an array in a line, but not several arrays", () => {
  expect(getListLayout(type("ARRAY_REAL"))).toBe("inline");
  expect(getListLayout(type("ARRAY_REAL", { multiValue: true }))).toBe("lines");
  expect(getListLayout(type("VARCHAR", { multiValue: true }))).toBe("pills");
  expect(getListLayout(type("ARRAY_STRING"))).toBe("lines");
});

describe("findListError", () => {
  it("names the first entry that does not parse", () => {
    expect(findListError(type("ARRAY_REAL"), [1.5, "58x", "n/a"], [])).toBe(
      'Entry 2: Stored value "58x" is not a number',
    );
    expect(findListError(type("ARRAY_REAL"), [1.5, "2.5"], [])).toBeNull();
  });

  it("finds it in the arrays of a multi-value property", () => {
    const arrays = type("ARRAY_INTEGER", { multiValue: true });
    expect(findListError(arrays, [[1], [2, "x"]], [])).toBe(
      'Entry 2: Entry 2: Stored value "x" is not a whole number',
    );
  });

  it("checks terms and objects as their single fields do", () => {
    const terms = type("CONTROLLEDVOCABULARY", {
      multiValue: true,
      vocabularyTerms: [{ code: "CDSE", label: "CdSe" }],
    });
    expect(findListError(terms, ["CDSE", "GONE"], [])).toMatch(
      /^Entry 2: "GONE" is not a term/,
    );
    expect(
      findListError(
        type("OBJECT", { multiValue: true }),
        ["20240101000000000-1"],
        [],
      ),
    ).toBe("Entry 1: Object not found: 20240101000000000-1");
  });
});

it("copies an entry per line, and an array as a row", () => {
  expect(toListCopyText([1.5, "2.50"])).toBe("1.5\n2.50");
  expect(
    toListCopyText([
      [1, 2],
      [3, 4],
    ]),
  ).toBe("1\t2\n3\t4");
});
