import { afterEach, describe, expect, it } from "vitest";

import { getCollectionOverviewMock } from "@/lib/collections/mockProvider";
import {
  changedFlags,
  changedTags,
  frozenFiles,
} from "@/lib/mocks/createdEntities";
import { getMockCollections, getMockObjects } from "@/lib/mocks/mockEntities";
import { getNewObjectMock } from "@/lib/objects/newObjectProvider";
import { getObjectOverviewMock } from "@/lib/objects/mockProvider";
import { getNewProjectMock } from "@/lib/projects/newProjectProvider";
import { getSpaceOverviewMock } from "@/lib/spaces/mockProvider";
import {
  changeTagsMock,
  freezeEntityMock,
  getOwnTagsMock,
} from "./entityActionsMock";

const object = getMockObjects().find((o) => o.code === "QD_B1_001")!;
const collection = getMockCollections().find(
  (c) => c.permId === object.collection?.permId,
)!;

afterEach(() => {
  changedFlags.clear();
  frozenFiles.clear();
  changedTags.clear();
});

describe("freezeEntityMock", () => {
  it("shows on the page and in lists, and keeps earlier flags", () => {
    const { kind, permId } = object;
    freezeEntityMock(kind, permId, ["frozenForParents"]);
    freezeEntityMock(kind, permId, ["frozenForDatasets"]);
    const frozen = {
      frozen: true,
      frozenForParents: true,
      frozenForDatasets: true,
      frozenForChildren: false,
    };
    expect(getObjectOverviewMock(permId)?.object).toMatchObject(frozen);
    const row = getCollectionOverviewMock(collection.permId)?.objects.rows.find(
      (o) => o.permId === permId,
    );
    expect(row).toMatchObject(frozen);
  });

  it("closes a collection and a space for new entities, not their content", () => {
    const placesOf = () =>
      getNewObjectMock({ typeCode: object.type.code })?.places.map(
        (place) => place.permId,
      );
    expect(placesOf()).toContain(collection.permId);
    freezeEntityMock("COLLECTION", collection.permId, ["frozenForObjects"]);
    expect(placesOf()).not.toContain(collection.permId);
    expect(getObjectOverviewMock(object.permId)?.object.frozen).toBe(false);

    freezeEntityMock("SPACE", "NANO_LAB", ["frozenForProjects"]);
    expect(getSpaceOverviewMock("NANO_LAB")?.space.frozen).toBe(true);
    expect(getNewProjectMock("NANO_LAB").space).toBeNull();
  });

  it("can freeze only the files, and freezes them with the entity", () => {
    const { kind, permId } = object;
    const current = () => getObjectOverviewMock(permId)?.object;
    expect(current()).toMatchObject({ frozenForFiles: false });
    freezeEntityMock(kind, permId, "FILES");
    expect(current()).toMatchObject({ frozen: false, frozenForFiles: true });

    freezeEntityMock("COLLECTION", collection.permId, []);
    expect(
      getCollectionOverviewMock(collection.permId)?.collection,
    ).toMatchObject({ frozen: true, frozenForFiles: true });
  });

  it("fails for an unknown entity", () => {
    expect(() => freezeEntityMock("OBJECT", "unknown", [])).toThrow();
  });
});

describe("changeTagsMock", () => {
  const { kind, permId, tags = [] } = object;
  const tagsNow = () => getObjectOverviewMock(permId)?.object.tags;

  it("adds and removes tags, and knows new ones afterwards", () => {
    changeTagsMock(kind, permId, { add: ["to-check"], remove: [tags[0]] });
    expect(tagsNow()).toEqual([...tags.slice(1), "to-check"]);
    expect(getOwnTagsMock()).toContain("to-check");
  });

  it("refuses what openBIS refuses", () => {
    expect(() =>
      changeTagsMock(kind, permId, { add: ["two words"], remove: [] }),
    ).toThrow();
    expect(tagsNow()).toEqual(tags);
  });
});
