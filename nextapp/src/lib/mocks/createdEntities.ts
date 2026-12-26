/**
 * Entities the user created in the app. They live in the memory of the server
 * until it restarts, so that their pages, lists, and links work in Phase 1.
 * Each list has the oldest first, and is empty in Storybook and after a start.
 */
import type {
  OpenbisCollectionDetail,
  OpenbisObjectDetail,
  OpenbisProject,
} from "@/lib/model/OpenBISModel";
import { permId } from "./entityBuilders";

interface CreatedEntities {
  projects: OpenbisProject[];
  collections: OpenbisCollectionDetail[];
  objects: OpenbisObjectDetail[];
}

const holder = globalThis as typeof globalThis & {
  // Routes can have their own copy of a module; `globalThis` is one for all.
  mockCreatedEntities?: CreatedEntities;
};

export const {
  projects: createdProjects,
  collections: createdCollections,
  objects: createdObjects,
}: CreatedEntities = (holder.mockCreatedEntities ??= {
  projects: [],
  collections: [],
  objects: [],
});

/** How many there are; changes with every new one. */
export const countCreatedEntities = () =>
  createdProjects.length + createdCollections.length + createdObjects.length;

/** `20260301120000000-900001` */
export function nextPermId(now: Date) {
  const time = now.toISOString().replace(/\D/g, "");
  return permId(`${time}-${900000 + countCreatedEntities()}`);
}
