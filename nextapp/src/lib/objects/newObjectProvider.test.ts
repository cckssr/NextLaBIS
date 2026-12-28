import { afterEach, describe, expect, it } from "vitest";

import type { EntityCreation } from "@/lib/entities/newEntity";
import { changedParents, createdObjects } from "@/lib/mocks/createdEntities";
import { collectionOldRuns } from "@/lib/mocks/entityShapes/entityShapeCases";
import { findMockCollection, qdCharProject } from "@/lib/mocks/mockCollection";
import { getMockObjects } from "@/lib/mocks/mockEntities";
import { referenceSampleType } from "@/lib/mocks/objectTypes/referenceSample";
import { getNavigationPathMock } from "@/lib/navigation/mockProvider";
import { toPlaceId } from "@/lib/utils/entityHref";
import { getObjectOverviewMock } from "./mockProvider";
import {
  createObjectMock,
  getNewObjectMock,
  getObjectTypeChoiceMock,
} from "./newObjectProvider";

const collection = findMockCollection("QD_STABILITY_TEST");
const solution: EntityCreation = {
  typeCode: "PRECURSOR_SOLUTION",
  placeId: toPlaceId(collection),
  properties: { NAME: "Zinc oleate" },
};

afterEach(() => {
  createdObjects.length = 0;
  changedParents.clear();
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

  it("links the object, or does not create it", () => {
    const idOf = (code: string) =>
      getMockObjects().find((o) => o.code === code)!.permId;
    const result = createObjectMock({
      ...solution,
      parents: [idOf("QD_HS_004")],
      children: [idOf("QD_B1_001")],
    });
    if (!result.ok) throw new Error("Not created");
    const { parents, children } = getObjectOverviewMock(result.permId)!;
    expect(parents.map(({ code }) => code)).toEqual(["QD_HS_004"]);
    expect(children.map(({ code }) => code)).toEqual(["QD_B1_001"]);

    // Its child would be above its parent.
    const circle = createObjectMock({
      ...solution,
      parents: [idOf("QD_B1_001")],
      children: [idOf("PRECURSOR_017")],
    });
    expect(circle).toMatchObject({
      ok: false,
      formError: expect.stringContaining("descends from it"),
    });
    expect(createdObjects).toHaveLength(1);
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

  it("takes over the parents of the source that accept another child", () => {
    const parentsOf = (code: string) => {
      const { permId } = getMockObjects().find((o) => o.code === code)!;
      return getNewObjectMock({ sourceId: permId })?.parents?.map(
        (parent) => parent.code,
      );
    };
    expect(parentsOf("QD_HS_002")).toEqual(["QD_B1_001", "QD_HS_004"]);
    expect(parentsOf("QD_B1_001")).toEqual(["PRECURSOR_017"]);
    expect(parentsOf("QD_HS_004")).toEqual([]);
  });

  it("links the object a child is created from", () => {
    const { permId } = getMockObjects().find((o) => o.code === "QD_B1_001")!;
    const child = (parentId: string) =>
      getNewObjectMock({ typeCode: "XRD", parentId });
    expect(child(permId)?.parents).toMatchObject([{ code: "QD_B1_001" }]);
    expect(child("1-1")).toBeNull();
  });

  it("knows no form for an unknown type or source", () => {
    expect(getNewObjectMock({ typeCode: "NOPE" })).toBeNull();
    expect(getNewObjectMock({ typeCode: "XRD", sourceId: "1-1" })).toBeNull();
  });
});

describe("getObjectTypeChoiceMock", () => {
  it("counts the types of the place", () => {
    const { types } = getObjectTypeChoiceMock(toPlaceId(collection));
    expect(types.some(({ usedInPlace }) => usedInPlace > 0)).toBe(true);
  });

  it("marks the type the collection is meant for", () => {
    const { types } = getObjectTypeChoiceMock(toPlaceId(collectionOldRuns));
    expect(types.filter(({ isDefault }) => isDefault)).toMatchObject([
      { code: "QUANTUM_DOT_SAMPLE" },
    ]);
  });

  it("takes an unknown place as none", () => {
    expect(getObjectTypeChoiceMock("1-1").place).toBeNull();
  });
});
