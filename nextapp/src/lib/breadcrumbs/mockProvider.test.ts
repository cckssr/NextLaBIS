import { describe, expect, it } from "vitest";

import {
  datasetOfCollectionOnly,
  datasetOfObjectOnly,
  objectInCollection,
  objectInSpaceOnly,
  objectWithoutCollection,
  sharedObject,
} from "@/lib/mocks/entityShapes/entityShapeCases";
import { getBreadcrumbsMock } from "./mockProvider";

const kinds = (...args: Parameters<typeof getBreadcrumbsMock>) =>
  getBreadcrumbsMock(...args).map((crumb) => crumb.kind);

describe("getBreadcrumbsMock", () => {
  it("lists every level of an object in a collection", () => {
    expect(getBreadcrumbsMock("OBJECT", objectInCollection.permId)).toEqual([
      expect.objectContaining({ label: "SPACE_ONE", href: "/space/SPACE_ONE" }),
      expect.objectContaining({ label: "QD_CHAR_2024" }),
      expect.objectContaining({
        label: "CdSe/ZnS core-shell series 2024",
        code: "QD_BATCH_001",
      }),
      expect.objectContaining({ label: "QD_B1_001" }),
    ]);
  });

  it("skips the levels an object does not have", () => {
    expect(kinds("OBJECT", objectWithoutCollection.permId)).toEqual([
      "SPACE",
      "PROJECT",
      "OBJECT",
    ]);
    expect(kinds("OBJECT", objectInSpaceOnly.permId)).toEqual([
      "SPACE",
      "OBJECT",
    ]);
    expect(kinds("OBJECT", sharedObject.permId)).toEqual(["OBJECT"]);
  });

  it("goes through the owner of a dataset", () => {
    expect(kinds("DATASET", datasetOfCollectionOnly.permId)).toEqual([
      "SPACE",
      "PROJECT",
      "COLLECTION",
      "DATASET",
    ]);
    expect(kinds("DATASET", datasetOfObjectOnly.permId)).toEqual([
      "SPACE",
      "PROJECT",
      "OBJECT",
      "DATASET",
    ]);
  });

  it("is empty for an unknown entity", () => {
    expect(getBreadcrumbsMock("OBJECT", "unknown")).toEqual([]);
    expect(getBreadcrumbsMock("SPACE", "UNKNOWN")).toEqual([]);
  });
});
