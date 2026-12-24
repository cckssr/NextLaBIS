import { describe, expect, it } from "vitest";

import { refTo } from "./entityBuilders";
import { collectionOverviewMock } from "./mockCollection";
import { allMockDatasets, allMockObjects } from "./mockEntities";
import { projectOverviewMock } from "./mockProject";
import { spaceOverviewMock } from "./mockSpace";

const byPermId = new Map(allMockObjects.map((o) => [o.permId, o]));

describe("mock entities", () => {
  it("uses unique permIds", () => {
    const ids = [...allMockObjects, ...allMockDatasets].map((e) => e.permId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses the code as permId of a space", () => {
    for (const { space } of spaceOverviewMock)
      expect(space.permId).toBe(space.code);
  });

  it("lists the same projects of SPACE_ONE in both project mocks", () => {
    for (const project of spaceOverviewMock[0].projects)
      expect(projectOverviewMock.projects.map(refTo)).toContainEqual(
        refTo(project),
      );
  });

  it("refers to collections that exist", () => {
    const collections = collectionOverviewMock.collections.map(refTo);
    for (const { code, collection } of allMockObjects)
      if (collection) expect(collections, code).toContainEqual(collection);
  });

  it("has every parent link in both directions", () => {
    for (const object of allMockObjects) {
      for (const parent of object.parents ?? []) {
        const other = byPermId.get(parent.permId);
        // Precursors are only known as reference targets.
        if (other) {
          expect(parent, object.code).toEqual(refTo(other));
          expect(other.children, object.code).toContainEqual(refTo(object));
        }
      }
      for (const child of object.children ?? []) {
        const other = byPermId.get(child.permId);
        expect(other?.parents, child.code).toContainEqual(refTo(object));
      }
    }
  });
});
