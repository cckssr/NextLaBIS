import { describe, expect, it } from "vitest";

import {
  allDatasetShapes,
  allObjectShapes,
  movedObject,
  sharedObject,
} from "./entityShapeCases";

describe("entity shape cases", () => {
  it("gives every dataset at least one owner", () => {
    for (const dataset of allDatasetShapes)
      expect(dataset.collection ?? dataset.object, dataset.code).toBeTruthy();
  });

  it("keeps the permId of a moved object and changes its identifier", () => {
    expect(movedObject.after.permId).toBe(movedObject.before.permId);
    expect(movedObject.after.identifier).not.toBe(
      movedObject.before.identifier,
    );
  });

  it("has objects without collection, project and space", () => {
    expect(allObjectShapes.some((o) => o.collection === null)).toBe(true);
    expect(allObjectShapes.some((o) => o.project === null)).toBe(true);
    expect(sharedObject.space).toBeNull();
    expect(sharedObject.identifier).toBe(`/${sharedObject.code}`);
  });

  it("uses unique permIds", () => {
    const ids = [...allObjectShapes, ...allDatasetShapes].map((e) => e.permId);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
