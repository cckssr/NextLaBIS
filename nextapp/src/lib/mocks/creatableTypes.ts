/** The types of the mock server the user can create objects and collections of. */
import { getCreatedTypes, withAllTypeChanges } from "./changedTypes";
import type { MockCollectionType } from "./collectionTypes/MockCollectionType";
import { mockCollectionTypes } from "./collectionTypes/mockCollectionTypes";
import { qdCharCollections } from "./mockCollection";
import type { MockObjectType } from "./objectTypes/MockObjectType";
import { instrumentsType } from "./objectTypes/instruments";
import {
  allMockReferenceObjects,
  mockObjectTypes,
} from "./objectTypes/mockObjectTypes";

type CreatableType = Pick<
  MockObjectType,
  "code" | "assignments" | "values" | "generatedCodePrefix"
> & { description?: string };

/**
 * Types of the lab stock without a file of their own. They have only a name,
 * and nobody described them, as happens on real servers.
 */
const stockTypes: CreatableType[] = [
  ...new Set(allMockReferenceObjects.map((o) => o.objectTypeCode)),
]
  .filter((code) => !mockObjectTypes.some((type) => type.code === code))
  .map((code) => ({
    code,
    assignments: instrumentsType.assignments.filter(
      ({ propertyType }) => propertyType.code === "NAME",
    ),
    values: {},
  }));

/** With what the user changed about them. */
export const getCreatableTypes = (): CreatableType[] =>
  withAllTypeChanges("OBJECT", [
    ...mockObjectTypes,
    ...stockTypes,
    ...getCreatedTypes("OBJECT"),
  ]);

export function findCreatableType(code: string): CreatableType | undefined {
  return getCreatableTypes().find((type) => type.code === code);
}

type CreatableCollectionType = Omit<MockCollectionType, "description"> & {
  description?: string;
};

/** Collection types without a file of their own have no properties. */
const collectionTypes: readonly CreatableCollectionType[] = [
  ...mockCollectionTypes,
  ...[...new Set(qdCharCollections.map(({ type }) => type.code))]
    .filter((code) => !mockCollectionTypes.some((type) => type.code === code))
    .map((code) => ({ code, assignments: [], values: {} })),
];

/** With what the user changed about them. */
export const getCreatableCollectionTypes = (): CreatableCollectionType[] =>
  withAllTypeChanges("COLLECTION", [
    ...collectionTypes,
    ...getCreatedTypes("COLLECTION"),
  ]);
