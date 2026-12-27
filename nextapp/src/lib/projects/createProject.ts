"use server";

import { revalidatePath } from "next/cache";

import type { EntityCreationResult } from "@/lib/entities/newEntity";
import { assertMockData } from "@/lib/mocks/assertMockData";
import type { ProjectCreation } from "./model";
import { createProjectMock } from "./newProjectProvider";

/**
 * Create a project. A server function, because the browser calls it.
 * Phase 1: Keeps the project in the memory of the server until it restarts.
 * Phase 2: Will create it through the openBIS API.
 */
export async function createProject(
  creation: ProjectCreation,
): Promise<EntityCreationResult> {
  assertMockData();
  const result = createProjectMock(creation);
  // Lists the browser has kept would miss it when the user goes back.
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
