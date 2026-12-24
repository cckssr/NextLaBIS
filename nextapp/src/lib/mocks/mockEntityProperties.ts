/** Properties of the mock objects and collections, found by their type. */
import { toDraftKey } from "../drafts/draftKey";
import { getEntityName } from "../entities/getEntityName";
import type { PropertiesOverview, WithName } from "../entities/model";
import type {
  OpenbisCollection,
  OpenbisObject,
  WithProperties,
} from "../model/OpenBISModel";
import { mockCollectionTypes } from "./collectionTypes/mockCollectionTypes";
import { commonUsers } from "./commonUsers";
import { findLabStockType } from "./mockLabStock";
import {
  allMockReferenceObjects,
  findMockObjectType,
} from "./objectTypes/mockObjectTypes";

type EntityWithProperties = OpenbisObject | OpenbisCollection;

function findType(entity: EntityWithProperties) {
  if (entity.kind === "COLLECTION")
    return mockCollectionTypes.find((type) => type.code === entity.type.code);
  return findMockObjectType(entity.type.code) ?? findLabStockType(entity);
}

/** What the page of an entity needs; without a mock type, no properties. */
export function getMockProperties(
  entity: EntityWithProperties,
): PropertiesOverview & WithProperties {
  const type = findType(entity);
  return {
    properties: type?.values[entity.code] ?? {},
    assignments: type?.assignments ?? [],
    referenceObjects: type ? allMockReferenceObjects : [],
    // Phase 2: server and user of the session
    draftKey: toDraftKey({
      instance: "mock",
      userId: commonUsers.johnDoe.userId,
      kind: entity.kind,
      id: { permId: entity.permId },
    }),
  };
}

/** The entity as lists show it. */
export function withMockName<T extends EntityWithProperties>(
  entity: T,
): WithName<T> {
  const { assignments, properties } = getMockProperties(entity);
  return { ...entity, name: getEntityName(assignments, properties) };
}
