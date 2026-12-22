// Mock data provider for objects
// This will be replaced with real openBIS API calls in Phase 2

import { allObjectsFlat } from "@/lib/mocks/mockCollectionObjects";
import {
  objectDetailAssignments,
  objectDetailMock,
} from "@/lib/mocks/mockObjectDetail";
import { mockReferenceObjects } from "@/lib/mocks/mockObjectReferences";
import { quantumDotValuesPartial } from "@/lib/mocks/mockPropertyTypes";
import type { ObjectOverview } from "./model";

/**
 * Get an object with its property values.
 * Phase 1: One quantum-dot object is fully filled, the others partly; the
 * other object types have no property mocks.
 * Phase 2: Will fetch from openBIS API
 *
 * @param permId The permId of the object
 * @returns The object overview or null if not found
 */
export function getObjectOverviewMock(permId: string): ObjectOverview | null {
  const object = allObjectsFlat.find((o) => o.permId === permId);
  if (!object) return null;
  if (object.objectType !== objectDetailMock.objectType) {
    return {
      object: { ...object, properties: {} },
      assignments: [],
      referenceObjects: [],
    };
  }
  return {
    object:
      permId === objectDetailMock.permId
        ? objectDetailMock
        : {
            ...object,
            properties: {
              ...quantumDotValuesPartial,
              SAMPLE_NAME: object.code,
            },
          },
    assignments: objectDetailAssignments,
    referenceObjects: mockReferenceObjects,
  };
}
