import { describe, expect, it } from "vitest";

import { parseDatasetCreation, parseEntityCreation } from "./entityCreation";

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

describe("new datasets", () => {
  const dataset = {
    typeCode: "RAW_DATA",
    placeId: "/object/1-1",
    properties: { NAME: "Spectrum" },
  };
  const uploadId = "0d5e1a52-7c3f-4b8e-9a51-2f6f0c1b7d10";

  it("are checked without an upload, and created with one", () => {
    expect(parseDatasetCreation(dataset)).toEqual(dataset);
    expect(parseDatasetCreation({ ...dataset, uploadId })).toBeNull();
    const data = { ...dataset, uploadId };
    expect(parseEntityCreation("DATASET", data)).toEqual({
      kind: "DATASET",
      data,
    });
    for (const body of [dataset, { ...data, uploadId: "../x" }])
      expect(parseEntityCreation("DATASET", body)).toBeNull();
  });
});
