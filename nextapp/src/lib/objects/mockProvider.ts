// Mock data provider for objects
// This will be replaced with real openBIS API calls in Phase 2

import { acceptsDatasets } from "@/lib/datasets/newDatasetProvider";
import { getMockDatasets, getMockObjects } from "@/lib/mocks/mockEntities";
import {
  getMockProperties,
  withMockName,
} from "@/lib/mocks/mockEntityProperties";
import type { EntityRef } from "@/lib/model/OpenBISModel";
import type { ObjectOverview } from "./model";

/** The objects behind references, in the order of the references. */
export function loadMockRefs(refs: readonly EntityRef<"OBJECT">[] = []) {
  const objects = getMockObjects();
  return refs.flatMap(({ permId }) =>
    objects.filter((o) => o.permId === permId).map(withMockName),
  );
}

/**
 * Get an object with its property values, relations and datasets.
 * Phase 1: Assignments and values come from the mock object types
 * (`lib/mocks/objectTypes/`); objects of other types have no properties.
 * Phase 2: Will fetch from openBIS API
 *
 * @param permId The permId of the object
 * @returns The object overview or null if not found
 */
export function getObjectOverviewMock(permId: string): ObjectOverview | null {
  const object = getMockObjects().find((o) => o.permId === permId);
  if (!object) return null;
  const { properties, ...overview } = getMockProperties(object);
  const [container = null] = loadMockRefs(
    object.container ? [object.container] : [],
  );
  return {
    ...overview,
    object: { ...object, properties },
    canEdit: true,
    canCreate: true,
    canCreateDataset: acceptsDatasets(object),
    canUploadFiles: !object.frozenForFiles,
    parents: loadMockRefs(object.parents),
    children: loadMockRefs(object.children),
    container,
    components: loadMockRefs(object.components),
    datasets: getMockDatasets()
      .filter((d) => d.object?.permId === permId)
      .map(withMockName),
  };
}
