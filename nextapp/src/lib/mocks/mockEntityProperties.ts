/** Properties of the mock objects, collections and datasets, found by type. */
import { toDraftKey } from "@/lib/drafts/draftKey";
import { getEntityName } from "@/lib/entities/getEntityName";
import type { PropertiesOverview, WithName } from "@/lib/entities/model";
import type {
  OpenbisCollection,
  OpenbisDataset,
  OpenbisEntity,
  OpenbisObject,
  WithProperties,
} from "@/lib/model/OpenBISModel";
import type {
  PropertyTypeDefinition,
  RawPropertyValue,
  RawPropertyValues,
} from "@/lib/properties/model";
import { isCommentLog } from "@/lib/properties/form/propertyAccess";
import { mockCollectionTypes } from "./collectionTypes/mockCollectionTypes";
import { mockDatasetTypes } from "./datasetTypes/mockDatasetTypes";
import { getInitialValues, getMockTerm, withTypeChanges } from "./changedTypes";
import { commonUsers } from "./commonUsers";
import {
  changedCommentLogs,
  createdCollections,
  createdDatasets,
  createdObjects,
} from "./createdEntities";
import { findCreatableType } from "./creatableTypes";
import { findLabStockType } from "./mockLabStock";
import {
  allMockReferenceObjects,
  findMockObjectType,
} from "./objectTypes/mockObjectTypes";

type EntityWithProperties = OpenbisObject | OpenbisCollection | OpenbisDataset;

function findOriginalType(entity: EntityWithProperties) {
  if (entity.kind === "COLLECTION")
    return mockCollectionTypes.find((type) => type.code === entity.type.code);
  if (entity.kind === "DATASET")
    return mockDatasetTypes.find((type) => type.code === entity.type.code);
  return (
    findMockObjectType(entity.type.code) ??
    findLabStockType(entity) ??
    // An object of a stock type the user created.
    findCreatableType(entity.type.code)
  );
}

/** With what the user changed about it. */
function findType(entity: EntityWithProperties) {
  const type = findOriginalType(entity);
  return (
    type && withTypeChanges(entity.kind, { ...type, code: entity.type.code })
  );
}

/** Key of the unsaved changes of an entity. */
export function getMockDraftKey({
  kind,
  permId,
}: Pick<OpenbisEntity, "kind" | "permId">): string {
  // Phase 2: server and user of the session
  return toDraftKey({
    instance: "mock",
    userId: commonUsers.johnDoe.userId,
    kind,
    id: { permId },
  });
}

/** The value after the data type or the terms of the property changed. */
function toCurrentValue(
  value: RawPropertyValue,
  propertyType: PropertyTypeDefinition,
): RawPropertyValue {
  const { dataType } = propertyType;
  if (dataType === "CONTROLLEDVOCABULARY") {
    if (typeof value === "string") return getMockTerm(propertyType, value);
    if (Array.isArray(value))
      return value.map((term) => getMockTerm(propertyType, String(term)));
  }
  if (dataType === "DATE" && typeof value === "string")
    return value.slice(0, "2026-03-01".length);
  const isText = dataType === "VARCHAR" || dataType === "MULTILINE_VARCHAR";
  return isText && (typeof value === "number" || typeof value === "boolean")
    ? String(value)
    : value;
}

/** What the page of an entity needs; without a mock type, no properties. */
export function getMockProperties(
  entity: EntityWithProperties,
): PropertiesOverview & WithProperties {
  const type = findType(entity);
  const created = [
    ...createdObjects,
    ...createdCollections,
    ...createdDatasets,
  ].find(({ permId }) => permId === entity.permId);
  const assignments = type?.assignments ?? [];
  const properties: RawPropertyValues = {
    ...getInitialValues(entity.kind, entity.type.code),
    ...(created?.properties ?? type?.values[entity.code]),
  };
  for (const { propertyType } of assignments) {
    const value = properties[propertyType.code];
    if (value !== undefined)
      properties[propertyType.code] = toCurrentValue(value, propertyType);
  }
  const commentLog = changedCommentLogs.get(entity.permId);
  const commentCode = assignments.find(isCommentLog)?.propertyType.code;
  return {
    properties:
      commentCode && commentLog
        ? { ...properties, [commentCode]: commentLog }
        : properties,
    assignments,
    referenceObjects: type ? allMockReferenceObjects : [],
    draftKey: getMockDraftKey(entity),
  };
}

/** The entity as lists show it. */
export function withMockName<T extends EntityWithProperties>(
  entity: T,
): WithName<T> {
  const { assignments, properties } = getMockProperties(entity);
  return { ...entity, name: getEntityName(assignments, properties) };
}
