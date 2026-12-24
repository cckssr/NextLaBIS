// Mock data provider for objects
// This will be replaced with real openBIS API calls in Phase 2

import { allMockObjects } from "@/lib/mocks/mockEntities";
import { getMockProperties } from "@/lib/mocks/mockEntityProperties";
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
  const { properties, ...overview } = getMockProperties(object);
  return { ...overview, object: { ...object, properties } };
}
