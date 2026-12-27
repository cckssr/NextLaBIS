"use server";

import { revalidatePath } from "next/cache";

import type { EntityPatch, EntitySaveResult } from "@/lib/entities/entityPatch";
import { assertMockData } from "@/lib/mocks/assertMockData";
import { saveObjectMock } from "./linkProvider";

/**
 * Save the changes of an object in one update. A server function, because the
 * browser calls it.
 * Phase 1: Keeps parents and children in the memory of the server until it
 * restarts, because they show on several pages. Accepts every change of a
 * property and stores nothing; a reload shows the mock values again.
 * Phase 2: Will update the object through the openBIS API. The API does not
 * detect concurrent changes, so load the object again first, compare with
 * `isSamePropertyValue` and return `propertyConflicts`. Send only the added
 * and removed parents and children, never the whole list (`RelationPatch`).
 */
export async function saveObject(
  permId: string,
  patch: EntityPatch,
): Promise<EntitySaveResult> {
  assertMockData();
  const result = saveObjectMock(permId, patch);
  // The pages of the other objects show the link, too.
  if (result.ok && (patch.parents || patch.children)) {
    revalidatePath("/", "layout");
  }
  return result;
}
