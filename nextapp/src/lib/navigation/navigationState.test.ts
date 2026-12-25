import { describe, expect, it } from "vitest";

import { parseNavigationState } from "./navigationState";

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
