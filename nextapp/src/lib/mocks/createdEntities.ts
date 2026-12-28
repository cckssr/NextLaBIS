/**
 * What the user created or changed in the app: entities, links between objects,
 * tags, comments, and what is frozen. It lives in the memory of the server until it
 * restarts, so that pages, lists, and links work in Phase 1. Each list has the
 * oldest first, and is empty in Storybook and after a start.
 */
import type { FreezeFlag } from "@/lib/entities/freezeState";
import type {
  EntityRef,
  OpenbisCollectionDetail,
  OpenbisEntity,
  OpenbisObjectDetail,
  OpenbisProject,
} from "@/lib/model/OpenBISModel";
import { permId } from "./entityBuilders";

interface CreatedEntities {
  projects: OpenbisProject[];
  collections: OpenbisCollectionDetail[];
  objects: OpenbisObjectDetail[];
  /** The parents of every object whose parents changed, by its permId. */
  parents: Map<string, EntityRef<"OBJECT">[]>;
  /** The comment log of every entity with a new comment, by its permId. */
  commentLogs: Map<string, string>;
  /** Raised with every change of `parents`. */
  revision: { parents: number };
  /** What was frozen, by `entityKey`: the entity itself and these flags. */
  flags: Map<string, ReadonlySet<FreezeFlag>>;
  /** The tags of every entity whose tags changed, by `entityKey`. */
  tags: Map<string, string[]>;
}

const holder = globalThis as typeof globalThis & {
  // Routes can have their own copy of a module; `globalThis` is one for all.
  mockCreatedEntities?: CreatedEntities;
};

export const {
  projects: createdProjects,
  collections: createdCollections,
  objects: createdObjects,
  parents: changedParents,
  commentLogs: changedCommentLogs,
  revision,
  flags: changedFlags,
  tags: changedTags,
}: CreatedEntities = (holder.mockCreatedEntities ??= {
  projects: [],
  collections: [],
  objects: [],
  parents: new Map(),
  commentLogs: new Map(),
  revision: { parents: 0 },
  flags: new Map(),
  tags: new Map(),
});

/** How many entities there are. */
export const countCreatedEntities = () =>
  createdProjects.length + createdCollections.length + createdObjects.length;

/** Replaces the parents of an object. */
export function setMockParents(
  permId: string,
  parents: EntityRef<"OBJECT">[],
): void {
  changedParents.set(permId, parents);
  revision.parents++;
}

/** A permId is unique only within a kind. */
const entityKey = ({ kind, permId }: Pick<OpenbisEntity, "kind" | "permId">) =>
  `${kind}:${permId}`;

/** Freezes an entity; flags that are set already stay. */
export function setMockFrozen(
  entity: OpenbisEntity,
  flags: readonly FreezeFlag[],
): void {
  const key = entityKey(entity);
  changedFlags.set(key, new Set([...(changedFlags.get(key) ?? []), ...flags]));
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
  if (!flags && !tags) return entity;
  return {
    ...entity,
    ...(tags && { tags }),
    ...(flags && {
      frozen: true,
      ...Object.fromEntries([...flags].map((flag) => [flag, true])),
    }),
  };
}

/** Differs after every new entity and every changed link. */
export const getMockRevision = () =>
  `${countCreatedEntities()}-${revision.parents}`;

/** `20260301120000000-900001` */
export function nextPermId(now: Date) {
  const time = now.toISOString().replace(/\D/g, "");
  return permId(`${time}-${900000 + countCreatedEntities()}`);
}
