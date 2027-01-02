// Mock data provider for creating spaces
// This will be replaced with real openBIS API calls in Phase 2

import { setSpaceUseMock } from "@/lib/eln/mockProvider";
import {
  normalizeEntityCode,
  takenCodeError,
  validateEntityCode,
} from "@/lib/entities/entityCode";
import type { EntityCreationResult } from "@/lib/entities/newEntity";
import { commonUsers } from "@/lib/mocks/commonUsers";
import { createdSpaces } from "@/lib/mocks/createdEntities";
import { mockSpace } from "@/lib/mocks/entityBuilders";
import { allMockSpaces } from "@/lib/mocks/mockEntities";
import type { SpaceCreation } from "./model";

/** Checks what openBIS checks, then keeps the space, see `createEntity`. */
export function createSpaceMock(creation: SpaceCreation): EntityCreationResult {
  const code = normalizeEntityCode(creation.code);
  // Deleted ones count, unlike in openBIS: the code is the permId as well, by
  // which the mocks remember what was deleted.
  const isTaken = [
    ...allMockSpaces.map(({ space }) => space),
    ...createdSpaces,
  ].some((space) => space.code === code);
  const codeError = !code
    ? "Required"
    : (validateEntityCode(code) ??
      (isTaken ? takenCodeError("SPACE", code) : undefined));
  if (codeError) return { ok: false, codeError };

  const now = new Date();
  const space = mockSpace({
    code,
    description: creation.description,
    registrator: commonUsers.johnDoe,
    registrationDate: now,
    modificationDate: now,
  });
  createdSpaces.push(space);
  if (creation.inventory) setSpaceUseMock(code, creation.inventory);
  return { ok: true, permId: space.permId, code };
}
