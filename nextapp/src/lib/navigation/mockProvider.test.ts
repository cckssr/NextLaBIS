import { describe, expect, it } from "vitest";

import {
  datasetOfCollectionOnly,
  datasetOfObjectOnly,
  objectInSpaceOnly,
  sharedObject,
} from "@/lib/mocks/entityShapes/entityShapeCases";
import { allMockObjects } from "@/lib/mocks/mockEntities";
import {
  getNavigationChildrenMock,
  getNavigationEntitiesMock,
  getNavigationPathMock,
} from "./mockProvider";
import type { NavigationNode } from "./model";

const codes = (nodes: NavigationNode[]) => nodes.map(({ code }) => code);
const childrenOf = (parent: NavigationNode | null) =>
  getNavigationChildrenMock({
    parent,
    sort: { by: "name", direction: "asc" },
    text: "",
    limit: 1000,
  }).nodes;
const findObject = (code: string) =>
  allMockObjects.find((object) => object.code === code)!;

describe("navigation mock", () => {
  it("assigns every space to a section", () => {
    const spaces = childrenOf(null);
    expect(spaces.find(({ code }) => code === "LAB")?.section).toBe(
      "INVENTORY",
    );
    expect(spaces.find(({ code }) => code === "SPACE_ONE")?.section).toBe(
      "LAB_NOTEBOOK",
    );
  });

  it("puts an object below its parent in the same collection", () => {
    const { permId } = findObject("QD_TA_DTA_001");
    const path = getNavigationPathMock("OBJECT", permId);
    expect(codes(path)).toEqual([
      "SPACE_ONE",
      "QD_CHAR_2024",
      "QD_THERMAL_ANALYSIS",
      "QD_TA_DSC_001",
      "QD_TA_DTA_001",
    ]);
    expect(codes(childrenOf(path[2]))).not.toContain("QD_TA_DTA_001");
    expect(codes(childrenOf(path[3]))).toEqual(["QD_TA_DTA_001"]);
  });

  it("does not put objects below parents in other places", () => {
    for (const object of allMockObjects) {
      const path = getNavigationPathMock("OBJECT", object.permId);
      const parent = path.at(-2);
      if (parent?.kind !== "OBJECT") continue;
      expect(findObject(parent.code).collection).toEqual(object.collection);
    }
  });

  it("finds every entity of the tree at the end of its path", () => {
    for (const { permId } of allMockObjects) {
      const path = getNavigationPathMock("OBJECT", permId);
      if (path.length === 0) continue;
      expect(codes(childrenOf(path.at(-2)!))).toContain(path.at(-1)!.code);
    }
  });

  it("ends at the owner of a dataset", () => {
    const lastKind = (id: string) =>
      getNavigationPathMock("DATASET", id).at(-1)?.kind;
    expect(lastKind(datasetOfObjectOnly.permId)).toBe("OBJECT");
    expect(lastKind(datasetOfCollectionOnly.permId)).toBe("COLLECTION");
  });

  it("knows objects directly in a space, but no shared or unknown ones", () => {
    const pathOf = (id: string) => getNavigationPathMock("OBJECT", id);
    expect(pathOf(objectInSpaceOnly.permId)).toHaveLength(2);
    expect(pathOf(sharedObject.permId)).toEqual([]);
    expect(pathOf("unknown")).toEqual([]);
  });

  it("finds entities by id, in order and without unknown ones", () => {
    const dataset = {
      kind: "DATASET",
      id: datasetOfObjectOnly.permId,
    } as const;
    const space = { kind: "SPACE", id: "LAB" } as const;
    expect(
      getNavigationEntitiesMock([
        dataset,
        { kind: "OBJECT", id: "unknown" },
        { kind: "PROJECT", id: "LAB" },
        space,
      ]).map(({ kind, permId }) => ({ kind, id: permId })),
    ).toEqual([dataset, space]);
  });
});
