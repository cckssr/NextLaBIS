import { afterEach, describe, expect, it } from "vitest";

import type { EntityCreation } from "@/lib/entities/newEntity";
import { createdObjects } from "@/lib/mocks/createdEntities";
import { collectionOldRuns } from "@/lib/mocks/entityShapes/entityShapeCases";
import { findMockCollection, qdCharProject } from "@/lib/mocks/mockCollection";
import { getMockObjects } from "@/lib/mocks/mockEntities";
import { referenceSampleType } from "@/lib/mocks/objectTypes/referenceSample";
import { getNavigationPathMock } from "@/lib/navigation/mockProvider";
import { getObjectOverviewMock } from "./mockProvider";
import {
  createObjectMock,
  getNewObjectMock,
  getObjectTypeChoiceMock,
} from "./newObjectProvider";

const collection = findMockCollection("QD_STABILITY_TEST");
const solution: EntityCreation = {
  typeCode: "PRECURSOR_SOLUTION",
  placeId: collection.permId,
  properties: { NAME: "Zinc oleate" },
};

afterEach(() => {
  createdObjects.length = 0;
});

describe("createObjectMock", () => {
  it("gives the object a page and a place in the tree", () => {
    const result = createObjectMock(solution);
    if (!result.ok) throw new Error("Not created");
    expect(result.code).toBe("PRE1");
    const { object } = getObjectOverviewMock(result.permId)!;
    expect(object.properties).toEqual(solution.properties);
    expect(object.identifier).toBe(`${qdCharProject.identifier}/PRE1`);
    expect(
      getNavigationPathMock("OBJECT", result.permId).map(({ code }) => code),
    ).toEqual(["SPACE_ONE", "QD_CHAR_2024", "QD_STABILITY_TEST", "PRE1"]);
  });

  it("counts on, and refuses a code that is taken", () => {
    createObjectMock(solution);
    expect(createObjectMock(solution)).toMatchObject({ code: "PRE2" });
    expect(createObjectMock({ ...solution, code: "pre1" })).toMatchObject({
      ok: false,
      codeError: expect.stringContaining("PRE1"),
    });
  });

  it("reports missing and repeated values at their property", () => {
    const code = "REFERENCE_SAMPLE.LOT_NUMBER";
    const creation = {
      ...solution,
      typeCode: referenceSampleType.code,
      properties: {},
    };
    expect(createObjectMock(creation)).toMatchObject({
      propertyErrors: { [code]: "Required" },
    });
    const taken = Object.values(referenceSampleType.values)
      .map((values) => values[code])
      .find(Boolean);
    expect(
      createObjectMock({ ...creation, properties: { [code]: taken } }),
    ).toMatchObject({
      propertyErrors: { [code]: expect.stringContaining("unique") },
    });
    expect(createdObjects).toHaveLength(0);
  });
});

describe("getNewObjectMock", () => {
  it("starts with values and place of the source", () => {
    const source = getMockObjects().find((o) => o.code === "QD_TA_DSC_001")!;
    const copy = getNewObjectMock({ sourceId: source.permId })!;
    expect(copy.type.code).toBe(source.type.code);
    expect(copy.place?.permId).toBe(source.collection?.permId);
    expect(Object.keys(copy.properties).length).toBeGreaterThan(0);
  });

  it("knows no form for an unknown type or source", () => {
    expect(getNewObjectMock({ typeCode: "NOPE" })).toBeNull();
    expect(getNewObjectMock({ typeCode: "XRD", sourceId: "1-1" })).toBeNull();
  });
});

describe("getObjectTypeChoiceMock", () => {
  it("counts the types of the place", () => {
    const { types } = getObjectTypeChoiceMock(collection.permId);
    expect(types.some(({ usedInPlace }) => usedInPlace > 0)).toBe(true);
  });

  it("marks the type the collection is meant for", () => {
    const { types } = getObjectTypeChoiceMock(collectionOldRuns.permId);
    expect(types.filter(({ isDefault }) => isDefault)).toMatchObject([
      { code: "QUANTUM_DOT_SAMPLE" },
    ]);
  });

  it("takes an unknown place as none", () => {
    expect(getObjectTypeChoiceMock("1-1").place).toBeNull();
  });
});
