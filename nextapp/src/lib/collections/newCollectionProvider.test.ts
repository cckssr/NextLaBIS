import { afterEach, describe, expect, it } from "vitest";

import type { EntityCreation } from "@/lib/entities/newEntity";
import {
  createdCollections,
  createdObjects,
} from "@/lib/mocks/createdEntities";
import { qdCharProject } from "@/lib/mocks/mockCollection";
import { getNavigationPathMock } from "@/lib/navigation/mockProvider";
import { createObjectMock } from "@/lib/objects/newObjectProvider";
import { getProjectOverviewMock } from "@/lib/projects/mockProvider";
import { entityHref, toPlaceId } from "@/lib/utils/entityHref";
import { getCollectionOverviewMock } from "./mockProvider";
import {
  createCollectionMock,
  getCollectionTypeChoiceMock,
  getNewCollectionMock,
} from "./newCollectionProvider";

const batch: EntityCreation = {
  typeCode: "SYNTHETIC_SAMPLE_BATCH",
  placeId: toPlaceId(qdCharProject),
  properties: { NAME: "InP", "SYNTHETIC_SAMPLE_BATCH.STATUS": "PLANNED" },
};

afterEach(() => {
  createdCollections.length = 0;
  createdObjects.length = 0;
});

describe("createCollectionMock", () => {
  it("gives the collection a page, a place in the tree, and takes objects", () => {
    const result = createCollectionMock(batch);
    if (!result.ok) throw new Error("Not created");
    const { collection } = getCollectionOverviewMock(result.permId)!;
    expect(collection.properties).toEqual(batch.properties);
    expect(
      getProjectOverviewMock(qdCharProject.permId)?.collections,
    ).toContainEqual(expect.objectContaining({ name: "InP" }));

    const object = createObjectMock({
      typeCode: "PRECURSOR_SOLUTION",
      placeId: entityHref("COLLECTION", result.permId),
      properties: {},
    });
    if (!object.ok) throw new Error("Not created");
    expect(
      getNavigationPathMock("OBJECT", object.permId).map(({ code }) => code),
    ).toEqual(["SPACE_ONE", "QD_CHAR_2024", "QD_CHAR_2024_EXP_1", "PRE1"]);
  });

  it("counts on, and refuses a code that is taken in the project", () => {
    createCollectionMock(batch);
    expect(createCollectionMock(batch)).toMatchObject({
      code: "QD_CHAR_2024_EXP_2",
    });
    expect(
      createCollectionMock({ ...batch, code: "qd_batch_001" }),
    ).toMatchObject({
      ok: false,
      codeError: expect.stringContaining("QD_BATCH_001"),
    });
  });

  it("reports missing values at their property", () => {
    expect(createCollectionMock({ ...batch, properties: {} })).toMatchObject({
      propertyErrors: { NAME: "Required" },
    });
    expect(createdCollections).toHaveLength(0);
  });
});

describe("types of new collections", () => {
  it("counts those of the project", () => {
    const { types } = getCollectionTypeChoiceMock(toPlaceId(qdCharProject));
    expect(
      types.find(({ code }) => code === "SYNTHETIC_SAMPLE_BATCH")?.usedInPlace,
    ).toBe(3);
  });

  it("knows no form for an unknown type", () => {
    expect(getNewCollectionMock({ typeCode: "NOPE" })).toBeNull();
  });
});
