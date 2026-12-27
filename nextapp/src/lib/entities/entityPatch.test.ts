import { describe, expect, it } from "vitest";

import { mergeEntityPatches } from "./entityPatch";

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

  it("keeps a cleared description", () => {
    expect(mergeEntityPatches([{ description: null }, {}])).toEqual({
      description: null,
    });
  });
});
