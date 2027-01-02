import { afterEach, describe, expect, it } from "vitest";

import { getBreadcrumbsMock } from "@/lib/breadcrumbs/mockProvider";
import { getCollectionOverviewMock } from "@/lib/collections/mockProvider";
import { getDatasetOverviewMock } from "@/lib/datasets/mockProvider";
import {
  changedFlags,
  changedPlaces,
  createdProjects,
  deletions,
  trash,
} from "@/lib/mocks/createdEntities";
import {
  getMockCollections,
  getMockDatasets,
  getMockObjects,
  getMockProjects,
} from "@/lib/mocks/mockEntities";
import type { OpenbisObject } from "@/lib/model/OpenBISModel";
import { getNavigationChildrenMock } from "@/lib/navigation/mockProvider";
import type { NavigationQuery } from "@/lib/navigation/model";
import { getObjectOverviewMock } from "@/lib/objects/mockProvider";
import { createProjectMock } from "@/lib/projects/newProjectProvider";
import { getProjectOverviewMock } from "@/lib/projects/mockProvider";
import { deleteForGoodMock, getTrashMock } from "@/lib/trash/mockProvider";
import { freezeEntityMock } from "./entityActionsMock";
import {
  deleteEntityMock,
  getMovePlacesMock,
  moveEntityMock,
  restoreDeletionMock,
} from "./movesAndDeletionsMock";

const findObject = (matches: (object: OpenbisObject) => boolean) =>
  getMockObjects().find(matches)!;

const withDataset = new Set(getMockDatasets().map((d) => d.object?.permId));
const measured = findObject(
  (o) => o.collection != null && withDataset.has(o.permId),
);
const collection = getMockCollections().find(
  (c) => c.permId === measured.collection?.permId,
)!;
const project = getMockProjects().find(
  (p) => p.permId === collection.project?.permId,
)!;
const otherProject = getMockProjects().find(
  (p) =>
    p.permId !== project.permId && p.space?.permId !== project.space?.permId,
)!;
const datasetsOf = (permId: string) =>
  getMockDatasets().filter((d) => d.object?.permId === permId);

/** Codes on one level of the navigation tree. */
const treeCodes = (parent: NonNullable<NavigationQuery["parent"]>) =>
  getNavigationChildrenMock({
    parent,
    sort: { by: "name", direction: "asc" },
    text: "",
    limit: 1000,
  }).nodes.map(({ code }) => code);

afterEach(() => {
  changedFlags.clear();
  changedPlaces.clear();
  deletions.clear();
  trash.clear();
  createdProjects.length = 0;
});

describe("moveEntityMock", () => {
  it("moves an object with its datasets, and keeps its links", () => {
    const { permId, code, parents, children } = measured;
    moveEntityMock("OBJECT", permId, otherProject);
    const moved = getObjectOverviewMock(permId)!.object;
    expect(moved).toMatchObject({
      collection: null,
      project: { permId: otherProject.permId },
      space: { code: otherProject.space?.code },
      identifier: `${otherProject.identifier}/${code}`,
    });
    const ids = (refs: typeof parents) => refs?.map((ref) => ref.permId);
    expect(ids(moved.parents)).toEqual(ids(parents));
    expect(ids(moved.children)).toEqual(ids(children));
    for (const dataset of datasetsOf(permId)) {
      expect(dataset.collection).toBeNull();
      expect(dataset.object?.identifier).toBe(moved.identifier);
    }
    expect(
      getCollectionOverviewMock(collection.permId)?.objects.rows.map(
        (o) => o.permId,
      ),
    ).not.toContain(permId);
  });

  it("moves a collection and a project with everything in it", () => {
    moveEntityMock("COLLECTION", collection.permId, otherProject);
    const identifier = `${otherProject.identifier}/${measured.code}`;
    expect(getObjectOverviewMock(measured.permId)?.object.identifier).toBe(
      identifier,
    );
    expect(treeCodes(otherProject)).toContain(collection.code);

    const { space } = project;
    moveEntityMock("PROJECT", otherProject.permId, space!);
    expect(
      getBreadcrumbsMock("OBJECT", measured.permId).map(({ label }) => label),
    ).toContain(space!.code);
    expect(getObjectOverviewMock(measured.permId)?.object.identifier).toBe(
      `/${space!.code}/${otherProject.code}/${measured.code}`,
    );
  });

  it("refuses what openBIS refuses", () => {
    const { permId } = measured;
    expect(() =>
      moveEntityMock("OBJECT", permId, {
        kind: "PROJECT",
        permId: "unknown" as typeof permId,
      }),
    ).toThrow("does not exist");

    // A project with the same code is there already.
    createProjectMock({
      placeId: `/space/${otherProject.space!.code}`,
      code: project.code,
    });
    expect(() =>
      moveEntityMock("PROJECT", project.permId, otherProject.space!),
    ).toThrow("is taken there already");

    freezeEntityMock("COLLECTION", collection.permId, ["frozenForObjects"]);
    expect(() => moveEntityMock("OBJECT", permId, otherProject)).toThrow(
      `${collection.code} is frozen`,
    );
    expect(getMovePlacesMock("OBJECT").map((p) => p.permId)).not.toContain(
      collection.permId,
    );
  });
});

describe("deleteEntityMock", () => {
  it("takes the datasets of an object along, and brings all of it back", () => {
    const { permId } = measured;
    const datasets = datasetsOf(permId);
    const before = getObjectOverviewMock(permId);
    const id = deleteEntityMock("OBJECT", permId)!;
    expect(getObjectOverviewMock(permId)).toBeNull();
    for (const dataset of datasets)
      expect(getDatasetOverviewMock(dataset.permId)).toBeNull();
    expect(treeCodes(collection)).not.toContain(measured.code);

    restoreDeletionMock(id);
    expect(getObjectOverviewMock(permId)).toEqual(before);
    expect(() => restoreDeletionMock(id)).toThrow();
  });

  it("removes the links to a deleted parent, not its children", () => {
    const child = findObject((o) => (o.parents?.length ?? 0) > 0);
    const [parent] = child.parents!;
    deleteEntityMock("OBJECT", parent.permId);
    expect(
      getObjectOverviewMock(child.permId)?.object.parents?.map((p) => p.permId),
    ).toEqual(child.parents!.slice(1).map((p) => p.permId));
  });

  it("takes components along", () => {
    const component = findObject((o) => o.container != null);
    deleteEntityMock("OBJECT", component.container!.permId);
    expect(getObjectOverviewMock(component.permId)).toBeNull();
  });

  it("deletes a collection with its content", () => {
    deleteEntityMock("COLLECTION", collection.permId);
    expect(getObjectOverviewMock(measured.permId)).toBeNull();
    expect(
      getProjectOverviewMock(project.permId)?.collections.map((c) => c.permId),
    ).not.toContain(collection.permId);
  });

  it("deletes a project only when it is empty, and for good", () => {
    expect(() => deleteEntityMock("PROJECT", project.permId)).toThrow(
      "not empty",
    );
    const result = createProjectMock({
      placeId: `/space/${project.space!.code}`,
      code: "EMPTY",
    });
    if (!result.ok) throw new Error("The project was not created");
    expect(deleteEntityMock("PROJECT", result.permId)).toBeNull();
    expect(getProjectOverviewMock(result.permId)).toBeNull();
  });

  it("does not delete what is frozen, or what has something frozen in it", () => {
    freezeEntityMock("OBJECT", measured.permId, []);
    for (const { kind, permId } of [measured, collection])
      expect(() => deleteEntityMock(kind, permId)).toThrow(
        `${measured.code} is frozen`,
      );
  });
});

describe("the trash", () => {
  it("lists a deletion with what went along", () => {
    const { length: datasetCount } = datasetsOf(measured.permId);
    deleteEntityMock("OBJECT", measured.permId, "Broken");
    expect(getTrashMock()).toMatchObject([
      {
        reason: "Broken",
        deleted: [{ kind: "OBJECT", identifier: measured.identifier }],
        contents: {
          COLLECTION: 0,
          DATASET: datasetCount,
        },
      },
    ]);
  });

  it("does not restore an object without its collection", () => {
    const object = deleteEntityMock("OBJECT", measured.permId)!;
    const place = deleteEntityMock("COLLECTION", collection.permId)!;
    expect(getTrashMock().map(({ id }) => id)).toEqual([place, object]);
    expect(() => restoreDeletionMock(object)).toThrow("Restore both together");
    restoreDeletionMock(object, place);
    expect(getTrashMock()).toEqual([]);
    expect(getObjectOverviewMock(measured.permId)).not.toBeNull();
  });

  it("names what has to be deleted for good together", () => {
    const object = deleteEntityMock("OBJECT", measured.permId)!;
    const place = deleteEntityMock("COLLECTION", collection.permId)!;
    expect(deleteForGoodMock([place])).toEqual([object]);
    expect(getTrashMock()).toHaveLength(2);
    expect(deleteForGoodMock([place, object])).toEqual([]);
    expect(getTrashMock()).toEqual([]);
    expect(getObjectOverviewMock(measured.permId)).toBeNull();
    expect(() => restoreDeletionMock(object)).toThrow();
  });
});
