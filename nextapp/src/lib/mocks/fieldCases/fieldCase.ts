/**
 * Story fixtures for the single property fields: a case is one real property
 * of a mock object type with one stored value. Stories take the label,
 * description, settings and value from the case instead of overriding them,
 * so every state a story shows exists in the mock data.
 */
import { rawToFieldState } from "@/lib/properties/form/fieldState";
import type {
  PropertyAssignment,
  PropertyCodec,
  RawPropertyValue,
} from "@/lib/properties/model";
import {
  getPropertyLock,
  PROPERTY_LOCK_TEXT,
} from "@/lib/properties/form/propertyAccess";
import type { MockObjectType } from "../objectTypes/MockObjectType";

export interface PropertyFieldCase {
  /** Code of the object type the property belongs to. */
  objectType: string;
  assignment: PropertyAssignment;
  /** The stored value, as openBIS returns it. */
  raw: RawPropertyValue | undefined;
}

/**
 * The case of property `code` of `type`, with the value of one of the
 * type's objects, the type's invalid value, or a value from another mock
 * record (e.g. `propertyValueCases`). Throws when the property or object
 * does not exist, so a renamed mock breaks the stories at once.
 */
export function fieldCase(
  type: MockObjectType,
  code: string,
  value:
    | { object: string }
    | { invalid: true }
    | { raw: RawPropertyValue | undefined },
): PropertyFieldCase {
  const assignment = type.assignments.find((a) => a.propertyType.code === code);
  if (!assignment) throw new Error(`No property ${code} in ${type.code}`);
  let raw: RawPropertyValue | undefined;
  if ("object" in value) {
    const values = type.values[value.object];
    if (!values) throw new Error(`No object ${value.object} in ${type.code}`);
    raw = values[code];
  } else if ("invalid" in value) {
    if (!type.invalidValues || !(code in type.invalidValues))
      throw new Error(`No invalid value for ${code} in ${type.code}`);
    raw = type.invalidValues[code];
  } else {
    raw = value.raw;
  }
  return { objectType: type.code, assignment, raw };
}

/**
 * The props a form passes to a field for this case: code, label,
 * description, mandatory, read-only (locked properties) and the parsed value.
 */
export function fieldCaseArgs<TValue>(
  fieldCase: PropertyFieldCase,
  codec: PropertyCodec<TValue>,
) {
  const { assignment, raw } = fieldCase;
  const { code, label, description } = assignment.propertyType;
  const lock = getPropertyLock(assignment, raw);
  return {
    code,
    label,
    description,
    mandatory: assignment.mandatory,
    readOnly: lock !== null,
    readOnlyReason: lock === null ? undefined : PROPERTY_LOCK_TEXT[lock],
    ...rawToFieldState(codec, raw),
  };
}
