// Mock data provider for the types
// This will be replaced with real openBIS API calls in Phase 2

import { setMockAssignments, withTypeChanges } from "@/lib/mocks/changedTypes";
import {
  getCreatableCollectionTypes,
  getCreatableTypes,
} from "@/lib/mocks/creatableTypes";
import { mockDatasetTypes } from "@/lib/mocks/datasetTypes/mockDatasetTypes";
import {
  allMockDatasets,
  countMockTrash,
  getMockCollections,
  getMockDatasets,
  getMockObjects,
} from "@/lib/mocks/mockEntities";
import { getMockProperties } from "@/lib/mocks/mockEntityProperties";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";
import type { PropertyAssignment } from "@/lib/properties/model";
import type {
  EntityTypeDetails,
  EntityTypeSummary,
  PropertyTypeDetails,
  PropertyTypeSummary,
  TypeKind,
} from "./model";
import { toPropertyTypeSummary } from "./propertyUsage";
import {
  areSameFields,
  findImpossibleValues,
  findNewlyMandatory,
  findQuestions,
  toTypeFields,
  TYPE_CHANGED_ERROR,
  type SaveTypeFields,
} from "./typeFields";
import { TYPE_KINDS } from "./typeHref";

interface MockType {
  code: string;
  description?: string;
  assignments: PropertyAssignment[];
  generatedCodePrefix?: string;
}

/** Dataset types without a file of their own have no properties. */
const getDatasetTypes = (): MockType[] =>
  [
    ...mockDatasetTypes,
    ...[...new Set(allMockDatasets.map(({ type }) => type.code))]
      .filter((code) => !mockDatasetTypes.some((type) => type.code === code))
      .map((code) => ({ code, assignments: [] })),
  ].map((type) => withTypeChanges("DATASET", type));

// Functions, because a production build has no mocks to read while it loads.
const TYPES: Record<TypeKind, () => readonly MockType[]> = {
  OBJECT: getCreatableTypes,
  COLLECTION: getCreatableCollectionTypes,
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

/** Asks what openBIS would ask, then keeps the change, see `saveTypeFields`. */
export const saveTypeFieldsMock: SaveTypeFields = async (kind, code, patch) => {
  const type = TYPES[kind]().find((t) => t.code === code);
  if (!type) return { ok: false, formError: "There is no such type any more." };
  if (!areSameFields(toTypeFields(type.assignments), patch.base))
    return { ok: false, formError: TYPE_CHANGED_ERROR };

  const entities = ENTITIES[kind]().filter((e) => e.type.code === code);
  const questions = await findQuestions(
    patch,
    entities.length,
    (property) =>
      entities.filter(
        (e) => !isEmptyRawValue(getMockProperties(e).properties[property]),
      ).length,
    () => countMockTrash(kind, code),
  );
  if (questions) {
    const impossible = findImpossibleValues(patch, questions);
    return Object.keys(impossible).length > 0
      ? { ok: false, fieldErrors: impossible }
      : { ok: false, questions };
  }

  const properties = getProperties();
  const assignments = patch.fields.map(
    ({ code: property, section, ...settings }, index): PropertyAssignment => ({
      ...(type.assignments.find((a) => a.propertyType.code === property) ?? {
        propertyType: properties.get(property)!.propertyType,
      }),
      ...settings,
      section: section || undefined,
      ordinal: index + 1,
    }),
  );
  const initialValues = Object.fromEntries(
    findNewlyMandatory(patch).map((property) => [
      property,
      patch.answers.initialValues[property] ?? null,
    ]),
  );
  setMockAssignments(kind, code, assignments, initialValues);
  return { ok: true };
};
