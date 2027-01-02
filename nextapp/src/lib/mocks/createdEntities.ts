/**
 * What the user created or changed in the app: entities, links between objects,
 * tags, comments, what is frozen, moved, and in the trash. It lives in the memory of the server until it
 * restarts, so that pages, lists, and links work in Phase 1. Each list has the
 * oldest first, and is empty in Storybook and after a start.
 */
import {
  ONLY_FILES,
  type FreezeFlag,
  type FreezeScope,
} from "@/lib/entities/freezeState";
import type { PlaceRef } from "@/lib/entities/movePlace";
import type {
  EntityRef,
  OpenbisCollectionDetail,
  OpenbisDatasetDetail,
  OpenbisEntity,
  OpenbisFile,
  OpenbisObjectDetail,
  OpenbisProject,
  OpenbisSpace,
} from "@/lib/model/OpenBISModel";
import type { TrashEntry } from "@/lib/trash/trash";
import { permId } from "./entityBuilders";

interface MockTrashEntry {
  entry: TrashEntry;
  /** What the deleted entities were in, as `entityKey`. */
  owners: string[];
}

interface CreatedEntities {
  spaces: OpenbisSpace[];
  projects: OpenbisProject[];
  collections: OpenbisCollectionDetail[];
  objects: OpenbisObjectDetail[];
  datasets: OpenbisDatasetDetail[];
  /** Names and sizes of uploaded files of datasets; not what is in them. */
  datasetFiles: OpenbisFile[];
  /** The files of every object or collection where they changed, by its permId. */
  entityFiles: Map<string, OpenbisFile[]>;
  /** How much of each file has arrived, by upload and path. */
  uploads: Map<string, Map<string, number>>;
  /** The parents of every object whose parents changed, by its permId. */
  parents: Map<string, EntityRef<"OBJECT">[]>;
  /** The comment log of every entity with a new comment, by its permId. */
  commentLogs: Map<string, string>;
  /** The new place of every entity that was moved, by `entityKey`. */
  places: Map<string, PlaceRef>;
  /** What each deletion took along, as `entityKey`; by the id of the deletion. */
  deletions: Map<string, ReadonlySet<string>>;
  /** The deletions that can be undone, by their id; the oldest first. */
  trash: Map<string, MockTrashEntry>;
  /** When which object got which parents, for its history. */
  parentLog: { permId: string; time: number; parentIds: string[] }[];
  /** When which entity (`entityKey`) was moved where, for its history. */
  placeLog: { key: string; time: number; place: PlaceRef }[];
  /** Raised with every change that the navigation tree shows. */
  revision: { changes: number };
  /** What was frozen, by `entityKey`: the entity itself and these flags. */
  flags: Map<string, ReadonlySet<FreezeFlag>>;
  /** Of which only the files were frozen, by `entityKey`. */
  frozenFiles: Set<string>;
  /** The tags of every entity whose tags changed, by `entityKey`. */
  tags: Map<string, string[]>;
}

const holder = globalThis as typeof globalThis & {
  // Routes can have their own copy of a module; `globalThis` is one for all.
  mockCreatedEntities?: CreatedEntities;
};

export const {
  spaces: createdSpaces,
  projects: createdProjects,
  collections: createdCollections,
  objects: createdObjects,
  datasets: createdDatasets,
  datasetFiles: uploadedFiles,
  entityFiles,
  uploads,
  parents: changedParents,
  places: changedPlaces,
  deletions,
  trash,
  commentLogs: changedCommentLogs,
  parentLog,
  placeLog,
  revision,
  flags: changedFlags,
  frozenFiles,
  tags: changedTags,
}: CreatedEntities = (holder.mockCreatedEntities ??= {
  spaces: [],
  projects: [],
  collections: [],
  objects: [],
  datasets: [],
  datasetFiles: [],
  entityFiles: new Map(),
  uploads: new Map(),
  parents: new Map(),
  commentLogs: new Map(),
  places: new Map(),
  deletions: new Map(),
  trash: new Map(),
  parentLog: [],
  placeLog: [],
  revision: { changes: 0 },
  flags: new Map(),
  frozenFiles: new Set(),
  tags: new Map(),
});

/** How many entities there are. */
export const countCreatedEntities = () =>
  createdSpaces.length +
  createdProjects.length +
  createdCollections.length +
  createdObjects.length +
  createdDatasets.length;

/** Replaces the parents of an object. */
export function setMockParents(
  permId: string,
  parents: EntityRef<"OBJECT">[],
): void {
  changedParents.set(permId, parents);
  parentLog.push({
    permId,
    time: Date.now(),
    parentIds: parents.map((parent) => parent.permId),
  });
  revision.changes++;
}

/** A permId is unique only within a kind. */
export const entityKey = ({
  kind,
  permId,
}: Pick<OpenbisEntity, "kind" | "permId">) => `${kind}:${permId}`;

/** Moves an entity; what is in it follows. */
export function setMockPlace(entity: OpenbisEntity, place: PlaceRef): void {
  changedPlaces.set(entityKey(entity), place);
  placeLog.push({ key: entityKey(entity), time: Date.now(), place });
  revision.changes++;
}

/** Hides entities until the deletion is undone. Returns its id. */
export function addMockDeletion(entities: readonly OpenbisEntity[]): string {
  const id = String(++revision.changes);
  deletions.set(id, new Set(entities.map(entityKey)));
  return id;
}

/** Brings back what a deletion took along. */
export function undoMockDeletion(id: string): void {
  revision.changes++;
  trash.delete(id);
  deletions.delete(id);
}

/** Whether what one deletion in the trash took along was the place of another. */
export const ownsDeletion = (id: string, other: string): boolean =>
  trash.get(other)?.owners.some((key) => deletions.get(id)?.has(key)) ?? false;

/** Whether an entity was deleted, itself or together with another one. */
export const isMockDeleted = (entity: Pick<OpenbisEntity, "kind" | "permId">) =>
  [...deletions.values()].some((keys) => keys.has(entityKey(entity)));

/** Whether any entity is somewhere else than the mocks say. */
export const hasMockPlaceChanges = () =>
  changedPlaces.size > 0 || deletions.size > 0;

/** Freezes an entity or its files; flags that are set already stay. */
export function setMockFrozen(entity: OpenbisEntity, scope: FreezeScope): void {
  const key = entityKey(entity);
  if (scope === ONLY_FILES) {
    frozenFiles.add(key);
    return;
  }
  changedFlags.set(key, new Set([...(changedFlags.get(key) ?? []), ...scope]));
}

/** Replaces the tags of an entity. */
export function setMockTags(entity: OpenbisEntity, tags: string[]): void {
  changedTags.set(entityKey(entity), tags);
}

/** The entity with its new tags and flags; the same one without any. */
export function withMockChanges<T extends OpenbisEntity>(entity: T): T {
  const key = entityKey(entity);
  const flags = changedFlags.get(key);
  const tags = changedTags.get(key);
  const hasFrozenFiles =
    "frozenForFiles" in entity && (flags || frozenFiles.has(key));
  if (!flags && !tags && !hasFrozenFiles) return entity;
  return {
    ...entity,
    ...(tags && { tags }),
    ...(flags && {
      frozen: true,
      ...Object.fromEntries([...flags].map((flag) => [flag, true])),
    }),
    ...(hasFrozenFiles && { frozenForFiles: true }),
  };
}

/** Differs after every new entity, changed link, move, and deletion. */
export const getMockRevision = () =>
  `${countCreatedEntities()}-${revision.changes}`;

/** `20260301120000000-900001` */
export function nextPermId(now: Date) {
  const time = now.toISOString().replace(/\D/g, "");
  return permId(`${time}-${900000 + countCreatedEntities()}`);
}
