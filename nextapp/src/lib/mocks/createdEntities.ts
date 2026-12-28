/**
 * What the user created in the app: entities, links between objects, and comments. It lives in the memory of the server
 * until it restarts, so that pages, lists, and links work in Phase 1. Each list
 * has the oldest first, and is empty in Storybook and after a start.
 */
import type {
  EntityRef,
  OpenbisCollectionDetail,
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
}: CreatedEntities = (holder.mockCreatedEntities ??= {
  projects: [],
  collections: [],
  objects: [],
  parents: new Map(),
  commentLogs: new Map(),
  revision: { parents: 0 },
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

/** Differs after every new entity and every changed link. */
export const getMockRevision = () =>
  `${countCreatedEntities()}-${revision.parents}`;

/** `20260301120000000-900001` */
export function nextPermId(now: Date) {
  const time = now.toISOString().replace(/\D/g, "");
  return permId(`${time}-${900000 + countCreatedEntities()}`);
}
