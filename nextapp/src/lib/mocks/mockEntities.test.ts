import { describe, expect, it } from "vitest";

import { refTo } from "./entityBuilders";
import {
  allMockCollections,
  allMockDatasets,
  allMockObjects,
  allMockProjects,
  allMockSpaces,
} from "./mockEntities";
import { allMockReferenceObjects } from "./objectTypes/mockObjectTypes";

const datasetByPermId = new Map(allMockDatasets.map((d) => [d.permId, d]));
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

  it("refers to datasets that exist, from both ends", () => {
    for (const dataset of allMockDatasets) {
      const ref = refTo(dataset);
      for (const parent of dataset.parents ?? [])
        expect(
          datasetByPermId.get(parent.permId)?.children,
          dataset.code,
        ).toContainEqual(ref);
      for (const component of dataset.components ?? [])
        expect(
          datasetByPermId.get(component.permId)?.containers,
          dataset.code,
        ).toContainEqual(ref);
    }
  });

  it("has a page for every object a property can point to", () => {
    for (const { permId, identifier, code } of allMockReferenceObjects) {
      const object = allMockObjects.find((o) => o.permId === permId);
      expect(object, code).toMatchObject({ code, identifier });
    }
  });

  it("refers to parents and containers that exist, from both ends", () => {
    for (const object of allMockObjects) {
      for (const parent of object.parents ?? []) {
        const other = byPermId.get(parent.permId);
        expect(other && refTo(other), object.code).toEqual(parent);
        expect(other?.children, object.code).toContainEqual(refTo(object));
      }
      if (object.container) {
        const other = byPermId.get(object.container.permId);
        expect(other && refTo(other), object.code).toEqual(object.container);
        expect(other?.components, object.code).toContainEqual(refTo(object));
      }
    }
  });
});
