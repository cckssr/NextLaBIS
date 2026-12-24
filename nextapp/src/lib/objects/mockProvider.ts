// Mock data provider for objects
// This will be replaced with real openBIS API calls in Phase 2

import { toDraftKey } from "@/lib/drafts/draftKey";
import { commonUsers } from "@/lib/mocks/commonUsers";
import { allMockObjects } from "@/lib/mocks/mockEntities";
import { findLabStockType } from "@/lib/mocks/mockLabStock";
import {
  allMockReferenceObjects,
  findMockObjectType,
} from "@/lib/mocks/objectTypes/mockObjectTypes";
import type { ObjectOverview } from "./model";

/**
 * Get an object with its property values.
 * Phase 1: Assignments and values come from the mock object types
 * (`lib/mocks/objectTypes/`); objects of other types have no properties.
 * Phase 2: Will fetch from openBIS API
 *
 * @param permId The permId of the object
 * @returns The object overview or null if not found
 */
export function getObjectOverviewMock(permId: string): ObjectOverview | null {
  const object = allMockObjects.find((o) => o.permId === permId);
  if (!object) return null;
  // Phase 2: server and user of the session
  const draftKey = toDraftKey({
    instance: "mock",
    userId: commonUsers.johnDoe.userId,
    kind: "OBJECT",
    id: { permId },
  });
  const type = findMockObjectType(object.type.code) ?? findLabStockType(object);
  return {
    object: { ...object, properties: type?.values[object.code] ?? {} },
    assignments: type?.assignments ?? [],
    referenceObjects: type ? allMockReferenceObjects : [],
    draftKey,
  };
}
