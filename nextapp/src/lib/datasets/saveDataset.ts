import type { EntityPatch, EntitySaveResult } from "@/lib/entities/entityPatch";

/**
 * Save the changes of a dataset in one update.
 * Phase 1: Accepts every change and stores nothing.
 * Phase 2: As for objects, see `saveObject`.
 */
export const saveDataset: (
  permId: string,
  patch: EntityPatch,
) => Promise<EntitySaveResult> = async () => ({ ok: true });
