// Mock data provider for objects
// This will be replaced with real openBIS API calls in Phase 2

import { afsFiles } from "@/lib/mocks/entityShapes/entityShapeCases";
import {
  allMockDatasets,
  allMockObjects,
  mockServer,
} from "@/lib/mocks/mockEntities";
import {
  getMockProperties,
  withMockName,
} from "@/lib/mocks/mockEntityProperties";
import type { EntityRef } from "@/lib/model/OpenBISModel";
import type { ObjectOverview } from "./model";

/** The objects behind references, in the order of the references. */
const loadRefs = (refs: readonly EntityRef<"OBJECT">[] = []) =>
  refs.flatMap(({ permId }) =>
    allMockObjects.filter((o) => o.permId === permId).map(withMockName),
  );

/**
 * Get an object with its property values, relations, datasets and files.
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
  const [container = null] = loadRefs(
    object.container ? [object.container] : [],
  );
  return {
    ...overview,
    object: { ...object, properties },
    parents: loadRefs(object.parents),
    children: loadRefs(object.children),
    container,
    components: loadRefs(object.components),
    datasets: allMockDatasets
      .filter((d) => d.object?.permId === permId)
      .map(withMockName),
    files: mockServer.afs
      ? afsFiles.filter((f) => f.ownerPermId === permId && !f.directory)
      : null,
  };
}
