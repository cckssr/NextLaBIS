// Mock data provider for the types
// This will be replaced with real openBIS API calls in Phase 2

import {
  creatableCollectionTypes,
  creatableTypes,
} from "@/lib/mocks/creatableTypes";
import { mockDatasetTypes } from "@/lib/mocks/datasetTypes/mockDatasetTypes";
import {
  allMockDatasets,
  getMockCollections,
  getMockDatasets,
  getMockObjects,
} from "@/lib/mocks/mockEntities";
import type { PropertyAssignment } from "@/lib/properties/model";
import type {
  EntityTypeDetails,
  EntityTypeSummary,
  PropertyTypeDetails,
  PropertyTypeSummary,
  TypeKind,
} from "./model";
import { toPropertyTypeSummary } from "./propertyUsage";
import { TYPE_KINDS } from "./typeHref";

interface MockType {
  code: string;
  description?: string;
  assignments: PropertyAssignment[];
  generatedCodePrefix?: string;
}

/** Dataset types without a file of their own have no properties. */
const getDatasetTypes = (): MockType[] => [
  ...mockDatasetTypes,
  ...[...new Set(allMockDatasets.map(({ type }) => type.code))]
    .filter((code) => !mockDatasetTypes.some((type) => type.code === code))
    .map((code) => ({ code, assignments: [] })),
];

// Functions, because a production build has no mocks to read while it loads.
const TYPES: Record<TypeKind, () => readonly MockType[]> = {
  OBJECT: () => creatableTypes,
  COLLECTION: () => creatableCollectionTypes,
  DATASET: getDatasetTypes,
};

const ENTITIES = {
  OBJECT: () => getMockObjects(),
  COLLECTION: () => getMockCollections(),
  DATASET: () => getMockDatasets(),
};

/** See `getEntityTypes`. */
export const getEntityTypesMock = (kind: TypeKind): EntityTypeSummary[] =>
  TYPES[kind]().map(({ code, description, assignments }) => ({
    code,
    description,
    fieldCount: assignments.length,
    isInternal: false,
  }));

/** See `getEntityType`. */
export function getEntityTypeMock(
  kind: TypeKind,
  code: string,
): EntityTypeDetails | null {
  const type = TYPES[kind]().find((t) => t.code === code);
  if (!type) return null;
  return {
    kind,
    code,
    description: type.description,
    isInternal: false,
    ...(kind === "OBJECT" && {
      generatedCodePrefix: type.generatedCodePrefix ?? code.slice(0, 3),
    }),
    assignments: type.assignments.toSorted((a, b) => a.ordinal - b.ordinal),
    entityCount: ENTITIES[kind]().filter((e) => e.type.code === code).length,
  };
}

/** Every property type of the mocks with the types that have it, by code. */
function getProperties(): Map<string, PropertyTypeDetails> {
  const found = new Map<string, PropertyTypeDetails>();
  for (const kind of TYPE_KINDS)
    for (const { code: typeCode, assignments } of TYPES[kind]())
      for (const { propertyType, mandatory } of assignments) {
        const details = found.get(propertyType.code) ?? {
          propertyType,
          usedIn: [],
        };
        details.usedIn.push({ kind, typeCode, mandatory });
        found.set(propertyType.code, details);
      }
  return found;
}

/** See `getPropertyTypes`. */
export const getPropertyTypesMock = (): PropertyTypeSummary[] =>
  [...getProperties().values()].map(({ propertyType, usedIn }) =>
    toPropertyTypeSummary(propertyType, usedIn.length),
  );

/** See `getPropertyType`. */
export const getPropertyTypeMock = (code: string): PropertyTypeDetails | null =>
  getProperties().get(code) ?? null;
