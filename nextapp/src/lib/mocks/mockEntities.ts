/**
 * Every entity the mock providers can find: SPACE_ONE and its neighbours, the
 * lab stock that properties point to, and the special shapes of
 * `entityShapes/`. Pages, breadcrumbs and links all read from here.
 */
import type { PlaceRef } from "@/lib/entities/movePlace";
import type { ServerCapabilities } from "@/lib/model/ServerCapabilities";
import type {
  EntityRef,
  OpenbisCollection,
  OpenbisDataset,
  OpenbisEntity,
  OpenbisFile,
  OpenbisObject,
  OpenbisProject,
  OpenbisSpace,
} from "@/lib/model/OpenBISModel";
import {
  afsFiles,
  allDatasetShapes,
  allObjectShapes,
  archiveContent,
  collectionOldRuns,
  serverCapabilities,
} from "./entityShapes/entityShapeCases";
import {
  changedParents,
  changedPlaces,
  createdCollections,
  createdDatasets,
  createdObjects,
  createdProjects,
  createdSpaces,
  entityKey,
  hasMockPlaceChanges,
  isMockDeleted,
  entityFiles,
  withMockChanges,
} from "./createdEntities";
import { objectPlaceFields, refTo } from "./entityBuilders";
import { qdCharCollections } from "./mockCollection";
import { allObjectsFlat } from "./mockCollectionObjects";
import { datasetsMock } from "./mockDatasets";
import { labStockObjects, labStockContent } from "./mockLabStock";
import { mockSpaceContents, type MockSpaceContent } from "./mockSpace";

/** The server the mock data stands for. */
const mockServer: ServerCapabilities = serverCapabilities.openbis7;

export const allMockSpaces: MockSpaceContent[] = [
  ...mockSpaceContents,
  labStockContent,
  archiveContent,
];

export const allMockProjects = allMockSpaces.flatMap(
  ({ projects }) => projects,
);

export const allMockCollections: OpenbisCollection[] = [
  ...qdCharCollections,
  collectionOldRuns,
];

/**
 * The mock spaces and those the user created since the server started, as the
 * user changed them.
 */
export function getMockSpaces(): OpenbisSpace[] {
  return [...allMockSpaces.map(({ space }) => space), ...createdSpaces]
    .filter((space) => !isMockDeleted(space))
    .map(withMockChanges);
}

/** How many entities of a type were deleted since the server started. */
export const countMockTrash = (
  kind: "OBJECT" | "COLLECTION" | "DATASET",
  typeCode: string,
): number =>
  [
    ...{
      OBJECT: [...allMockObjects, ...createdObjects],
      COLLECTION: [...allMockCollections, ...createdCollections],
      DATASET: allMockDatasets,
    }[kind],
  ].filter((entity) => entity.type.code === typeCode && isMockDeleted(entity))
    .length;

/** Entities by permId. */
const byPermId = <T extends OpenbisEntity>(entities: readonly T[]) =>
  new Map<string, T>(entities.map((entity) => [entity.permId, entity]));

/** The references to what still exists, with the current identifiers. */
const currentRefs = <T extends OpenbisObject | OpenbisDataset>(
  refs: readonly EntityRef<T["kind"]>[] | undefined,
  entities: ReadonlyMap<string, T>,
) =>
  refs?.flatMap(({ permId }) => {
    const entity = entities.get(permId);
    return entity ? [refTo<T["kind"]>(entity)] : [];
  });

/**
 * The mock projects and those the user created since the server started, as the
 * user changed them.
 */
export function getMockProjects(): OpenbisProject[] {
  return [...allMockProjects, ...createdProjects]
    .filter((project) => !isMockDeleted(project))
    .map((project) => {
      const place = changedPlaces.get(entityKey(project));
      const space = getMockSpaces().find((s) => s.permId === place?.permId);
      return space
        ? {
            ...project,
            space: refTo(space),
            identifier: `/${space.code}/${project.code}`,
          }
        : project;
    })
    .map(withMockChanges);
}

/** The same for collections. */
export function getMockCollections(): OpenbisCollection[] {
  const all = [...allMockCollections, ...createdCollections];
  if (!hasMockPlaceChanges()) return all.map(withMockChanges);
  const projects = byPermId(getMockProjects());
  return all
    .filter((collection) => !isMockDeleted(collection))
    .map((collection) => {
      const place = changedPlaces.get(entityKey(collection));
      // Also without a move of its own: its project can have a new space.
      const project = projects.get(
        place?.permId ?? collection.project?.permId ?? "",
      );
      return project
        ? {
            ...collection,
            project: refTo(project),
            identifier: `${project.identifier}/${collection.code}`,
          }
        : collection;
    })
    .map(withMockChanges);
}

const objects = [
  ...new Set([...allObjectsFlat, ...allObjectShapes, ...labStockObjects]),
];

/**
 * The mocks state only parents and containers. Children and components follow
 * from them, so both ends of a relation always agree.
 */
function withOtherEnds(all: readonly OpenbisObject[]): OpenbisObject[] {
  const children = new Map<string, EntityRef<"OBJECT">[]>();
  const components = new Map<string, EntityRef<"OBJECT">[]>();
  const add = (map: typeof children, key: string, object: OpenbisObject) =>
    map.set(key, [...(map.get(key) ?? []), refTo(object)]);
  for (const object of all) {
    for (const { permId } of object.parents ?? []) {
      add(children, permId, object);
    }
    if (object.container) add(components, object.container.permId, object);
  }
  return all.map((object) => ({
    ...object,
    children: children.get(object.permId) ?? [],
    components: components.get(object.permId) ?? [],
  }));
}

export const allMockObjects = withOtherEnds(objects);

/** Every object where it is now, without those in the trash. */
function inCurrentPlaces(all: readonly OpenbisObject[]): OpenbisObject[] {
  const projects = byPermId(getMockProjects());
  const collections = byPermId(getMockCollections());
  const placed = all
    .filter((object) => !isMockDeleted(object))
    .map((object) => {
      const place: PlaceRef | null | undefined =
        changedPlaces.get(entityKey(object)) ??
        object.collection ??
        object.project;
      const collection =
        place?.kind === "COLLECTION"
          ? collections.get(place.permId)
          : undefined;
      const project =
        place?.kind === "PROJECT" ? projects.get(place.permId) : undefined;
      // An object directly in a space stays there.
      if (!collection && !project) return object;
      return {
        ...object,
        ...objectPlaceFields({ project, collection }, object.code),
      };
    });
  const byId = byPermId(placed);
  return placed.map((object) => ({
    ...object,
    parents: currentRefs(object.parents, byId),
    container: object.container && currentRefs([object.container], byId)?.at(0),
  }));
}

/** The same for objects, with the links the user changed. */
export function getMockObjects(): OpenbisObject[] {
  const isUnchanged =
    createdObjects.length === 0 &&
    changedParents.size === 0 &&
    !hasMockPlaceChanges();
  if (isUnchanged) return allMockObjects.map(withMockChanges);
  const all = [...objects, ...createdObjects].map((object) => ({
    ...object,
    parents: changedParents.get(object.permId) ?? object.parents,
  }));
  return withOtherEnds(hasMockPlaceChanges() ? inCurrentPlaces(all) : all).map(
    withMockChanges,
  );
}

const datasets = [...datasetsMock, ...allDatasetShapes];

/** Here the mocks state parents and components, see `allMockObjects`. */
export const allMockDatasets: OpenbisDataset[] = datasets.map((dataset) => ({
  ...dataset,
  children: datasets
    .filter((d) => d.parents?.some((p) => p.permId === dataset.permId))
    .map(refTo),
  containers: datasets
    .filter((d) => d.components?.some((c) => c.permId === dataset.permId))
    .map(refTo),
}));

/** The same, as the user changed them. */
export function getMockDatasets(): OpenbisDataset[] {
  const all = [...allMockDatasets, ...createdDatasets];
  if (!hasMockPlaceChanges()) return all.map(withMockChanges);
  const collections = byPermId(getMockCollections());
  const objects = byPermId(getMockObjects());
  const existing = all.filter((dataset) => !isMockDeleted(dataset));
  const byId = byPermId(existing);
  return existing
    .map((dataset) => {
      const object = objects.get(dataset.object?.permId ?? "");
      const collection = collections.get(dataset.collection?.permId ?? "");
      return {
        ...dataset,
        object: object ? refTo(object) : dataset.object,
        // A dataset is always where its object is.
        collection: object
          ? object.collection
          : collection
            ? refTo(collection)
            : dataset.collection,
        parents: currentRefs(dataset.parents, byId),
        children: currentRefs(dataset.children, byId),
        containers: currentRefs(dataset.containers, byId),
        components: currentRefs(dataset.components, byId),
      };
    })
    .map(withMockChanges);
}

/**
 * Files stored directly on an object or collection, without folders; `null`
 * if the server has no such files.
 */
/** With folders, and with what is in the trash. */
export function getMockFiles(ownerPermId: string): OpenbisFile[] | null {
  if (!mockServer.afs) return null;
  return (
    entityFiles.get(ownerPermId) ??
    afsFiles.filter((file) => file.ownerPermId === ownerPermId)
  );
}
