import { describe, expect, it } from "vitest";

import { refTo } from "./entityBuilders";
import {
  allMockCollections,
  allMockDatasets,
  allMockObjects,
  allMockProjects,
  allMockSpaces,
} from "./mockEntities";
import { projectOverviewMock } from "./mockProject";
import { spaceOverviewMock } from "./mockSpace";
import { allMockReferenceObjects } from "./objectTypes/mockObjectTypes";

const byPermId = new Map(allMockObjects.map((o) => [o.permId, o]));

describe("mock entities", () => {
  it("uses unique permIds", () => {
    const ids = [
      ...allMockProjects,
      ...allMockCollections,
      ...allMockObjects,
      ...allMockDatasets,
    ].map((e) => e.permId);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("uses the code as permId of a space", () => {
    for (const { space } of allMockSpaces)
      expect(space.permId).toBe(space.code);
  });

  it("lists the same projects of SPACE_ONE in both project mocks", () => {
    for (const project of spaceOverviewMock[0].projects)
      expect(projectOverviewMock.projects.map(refTo)).toContainEqual(
        refTo(project),
      );
  });

  it("refers to collections that exist", () => {
    const collections = allMockCollections.map(refTo);
    for (const { code, collection } of allMockObjects)
      if (collection) expect(collections, code).toContainEqual(collection);
  });

  it("refers to projects that exist", () => {
    const projects = allMockProjects.map(refTo);
    for (const { code, project } of [...allMockCollections, ...allMockObjects])
      if (project) expect(projects, code).toContainEqual(project);
  });

  it("has a page for every object a property can point to", () => {
    for (const { permId, identifier, code } of allMockReferenceObjects) {
      const object = allMockObjects.find((o) => o.permId === permId);
      expect(object, code).toMatchObject({ code, identifier });
    }
  });

  it("has every parent link in both directions", () => {
    for (const object of allMockObjects) {
      for (const parent of object.parents ?? []) {
        const other = byPermId.get(parent.permId);
        expect(other && refTo(other), object.code).toEqual(parent);
        expect(other?.children, object.code).toContainEqual(refTo(object));
      }
      for (const child of object.children ?? []) {
        const other = byPermId.get(child.permId);
        expect(other?.parents, child.code).toContainEqual(refTo(object));
      }
    }
  });
});
