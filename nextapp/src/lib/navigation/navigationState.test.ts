import { describe, expect, it } from "vitest";

import { parseNavigationState, parseNavigationWidth } from "./navigationState";

describe("parseNavigationState", () => {
  it("reads what was stored", () => {
    const state = {
      sort: { by: "name", direction: "desc" },
      expanded: { "SPACE:A": true, "#X": false },
    };
    expect(parseNavigationState(JSON.stringify(state))).toEqual(state);
  });

  it("leaves out what it does not know", () => {
    expect(
      parseNavigationState(
        '{"sort":{"by":"size","direction":"asc"},"expanded":{"a":true,"b":1}}',
      ),
    ).toEqual({ expanded: { a: true } });
    for (const json of [null, "", "{", "3", "null", "[]"]) {
      expect(parseNavigationState(json)).toEqual({});
    }
  });
});

describe("parseNavigationWidth", () => {
  it("accepts only widths the user can set", () => {
    expect(parseNavigationWidth("420")).toBe(420);
    for (const value of [undefined, "", "wide", "20", "260", "5000"]) {
      expect(parseNavigationWidth(value)).toBeUndefined();
    }
  });
});
