import type { MockObjectType } from "../objectTypes/MockObjectType";

/**
 * A collection type of the mocks: property assignments, and values by
 * collection code, in the same form as for object types.
 */
export type MockCollectionType = Pick<
  MockObjectType,
  "code" | "description" | "assignments" | "values"
>;
