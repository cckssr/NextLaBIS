/** The object types of the mock server, as the user can create objects of. */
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

export const creatableTypes: readonly CreatableType[] = [
  ...mockObjectTypes,
  ...stockTypes,
];

export function findCreatableType(code: string): CreatableType | undefined {
  return creatableTypes.find((type) => type.code === code);
}
