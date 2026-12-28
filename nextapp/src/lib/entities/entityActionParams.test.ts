import { describe, expect, it } from "vitest";

import { parseFreezeFlags, parseTagPatch } from "./entityActionParams";

describe("parseFreezeFlags", () => {
  it("accepts the flags of the kind, also none", () => {
    expect(parseFreezeFlags("OBJECT", ["frozenForParents"])).toEqual([
      "frozenForParents",
    ]);
    expect(parseFreezeFlags("OBJECT", [])).toEqual([]);
  });

  it.each([null, "frozenForParents", [1], ["frozenForProjects"], ["frozen"]])(
    "refuses %j",
    (body) => expect(parseFreezeFlags("OBJECT", body)).toBeNull(),
  );
});

describe("parseTagPatch", () => {
  it("accepts tags to add and remove", () => {
    const patch = { add: ["new"], remove: ["old"] };
    expect(parseTagPatch(patch)).toEqual(patch);
  });

  it.each([null, [], { add: ["new"] }, { add: ["two words"], remove: [] }])(
    "refuses %j",
    (body) => expect(parseTagPatch(body)).toBeNull(),
  );
});
