import { describe, expect, it } from "vitest";

import { toDescriptionPatch } from "./descriptionProperty";

describe("toDescriptionPatch", () => {
  it("is empty without a change", () => {
    expect(toDescriptionPatch({})).toEqual({});
  });

  it("is no property any more", () => {
    expect(
      toDescriptionPatch({ properties: { DESCRIPTION: "<p>Films</p>" } }),
    ).toEqual({ description: "<p>Films</p>" });
  });

  it("clears the description with null", () => {
    expect(toDescriptionPatch({ properties: { DESCRIPTION: null } })).toEqual({
      description: null,
    });
  });
});
