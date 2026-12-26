"use server";

import { revalidatePath } from "next/cache";

import type {
  EntityCreation,
  EntityCreationResult,
} from "@/lib/entities/newEntity";
import { assertMockData } from "@/lib/mocks/assertMockData";
import { createCollectionMock } from "./newCollectionProvider";

/**
 * Create a collection. A server function, because the browser calls it.
 * Phase 1: Keeps the collection in the memory of the server until it restarts.
 * Phase 2: Will create it through the openBIS API. Without a code, ask the
 * ELN service for the next one first (`getNextExperimentCode`), as the
 * official UI does.
 */
export async function createCollection(
  creation: EntityCreation,
): Promise<EntityCreationResult> {
  assertMockData();
  const result = createCollectionMock(creation);
  // Lists the browser has kept would miss it when the user goes back.
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
