import type { MockObjectType } from "../objectTypes/MockObjectType";

/**
 * A dataset type of the mocks: property assignments, and values by dataset
 * code (its permId), in the same form as for object types.
 */
export type MockDatasetType = Pick<
  MockObjectType,
  "code" | "description" | "assignments" | "values"
>;
