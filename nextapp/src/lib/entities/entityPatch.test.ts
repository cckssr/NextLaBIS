import { describe, expect, it } from "vitest";

import { applyRelationPatch, mergeEntityPatches } from "./entityPatch";

describe("mergeEntityPatches", () => {
  it("is empty if no part changed anything", () => {
    expect(mergeEntityPatches([{}, {}])).toEqual({});
  });

  it("keeps the properties of every part", () => {
    expect(
      mergeEntityPatches([
        { properties: { NAME: "QD_1" } },
        {},
        { properties: { NOTES: null } },
      ]),
    ).toEqual({ properties: { NAME: "QD_1", NOTES: null } });
  });

  it("keeps the values before the changes", () => {
    expect(
      mergeEntityPatches([
        { properties: { NAME: "QD_1" }, before: { NAME: null } },
        { properties: { NOTES: null }, before: { NOTES: "old" } },
      ]).before,
    ).toEqual({ NAME: null, NOTES: "old" });
  });

  it("keeps a cleared description", () => {
    expect(mergeEntityPatches([{ description: null }, {}])).toEqual({
      description: null,
    });
  });

  it("keeps the changes of both relations", () => {
    const parents = { add: ["1"], remove: [] };
    const children = { add: [], remove: ["2"] };
    expect(mergeEntityPatches([{ parents }, { children }])).toEqual({
      parents,
      children,
    });
  });
});

describe("applyRelationPatch", () => {
  it("adds and removes", () => {
    expect(applyRelationPatch(["1", "2"])).toEqual(["1", "2"]);
    expect(
      applyRelationPatch(["1", "2"], { add: ["3"], remove: ["1"] }),
    ).toEqual(["2", "3"]);
  });
});
