import { describe, expect, it } from "vitest";

import { parseEntityCreation } from "./entityCreation";

const object = {
  typeCode: "PRECURSOR_SOLUTION",
  placeId: "/collection/1-1",
  properties: { NAME: "Zinc oleate", TAGS: ["a", null] },
  parents: ["2-2"],
};
const space = { code: "LAB", description: "<p>Lasers</p>" };
const project = { placeId: "/space/LAB", code: "NEW" };

describe("parseEntityCreation", () => {
  it("accepts what the forms send", () => {
    expect(parseEntityCreation("OBJECT", object)).toEqual({
      kind: "OBJECT",
      data: object,
    });
    expect(parseEntityCreation("PROJECT", project)).toEqual({
      kind: "PROJECT",
      data: project,
    });
    expect(parseEntityCreation("SPACE", space)).toEqual({
      kind: "SPACE",
      data: space,
    });
  });

  it("refuses fields that are missing, unknown, or of another form", () => {
    for (const body of [
      null,
      [],
      { ...object, placeId: undefined },
      { ...object, spaceId: "LAB" },
      { ...object, properties: { NAME: { "@type": "x" } } },
      { ...object, parents: "2-2" },
      { ...object, code: 5 },
    ])
      expect(parseEntityCreation("OBJECT", body)).toBeNull();
    expect(
      parseEntityCreation("PROJECT", { ...project, code: undefined }),
    ).toBeNull();
  });

  it("links only objects, puts a space into nothing, and creates no datasets", () => {
    expect(parseEntityCreation("COLLECTION", object)).toBeNull();
    expect(parseEntityCreation("SPACE", project)).toBeNull();
    expect(parseEntityCreation("DATASET", object)).toBeNull();
  });
});
