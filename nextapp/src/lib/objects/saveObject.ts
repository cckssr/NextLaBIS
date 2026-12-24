import type { EntityPatch, EntitySaveResult } from "@/lib/entities/entityPatch";

/**
 * Save the changes of an object in one update.
 * Phase 1: Accepts every change and stores nothing; a reload shows the mock
 * values again.
 * Phase 2: Will update the object through the openBIS API. The API does not
 * detect concurrent changes, so load the object again first, compare with
 * `isSamePropertyValue` and return `propertyConflicts`.
 */
export const saveObject: (
  permId: string,
  patch: EntityPatch,
) => Promise<EntitySaveResult> = async () => ({ ok: true });
