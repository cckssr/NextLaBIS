import { describe, expect, it } from "vitest";

import { applyTagPatch, toTagPatch, validateTag } from "./tags";

describe("validateTag", () => {
  it.each(["CdSe", "2024-Q1", "blau_ü.#", "x".repeat(100)])(
    "accepts %s",
    (tag) => expect(validateTag(tag)).toBeNull(),
  );

  it.each(["", "two words", "a,b", "a/b", "a\\b", "x".repeat(101)])(
    "refuses “%s”",
    (tag) => expect(validateTag(tag)).toEqual(expect.any(String)),
  );
});

describe("toTagPatch", () => {
  it("names only what changed", () => {
    expect(toTagPatch(["a", "b"], ["b", "c"])).toEqual({
      add: ["c"],
      remove: ["a"],
    });
  });

  it("ignores another spelling of the same tag", () => {
    expect(toTagPatch(["Red"], ["RED", "red"])).toEqual({
      add: [],
      remove: [],
    });
    expect(toTagPatch([], ["red", "Red"])).toEqual({
      add: ["red"],
      remove: [],
    });
  });
});

describe("applyTagPatch", () => {
  it("adds and removes regardless of the case", () => {
    expect(
      applyTagPatch(["Red", "blue"], { add: ["Blue", "new"], remove: ["RED"] }),
    ).toEqual(["blue", "new"]);
  });
});
