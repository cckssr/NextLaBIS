import { getPropertyLock } from "@/lib/properties/form/propertyAccess";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";

/** Belong to the one entity they were written at; `$` on openBIS 20.10. */
const NOT_COPIED = /^\$?(XMLCOMMENTS|ANNOTATIONS_STATE)$/;

function isCopied(assignment: PropertyAssignment): boolean {
  if (assignment.unique || NOT_COPIED.test(assignment.propertyType.code)) {
    return false;
  }
  const lock = getPropertyLock(assignment);
  // The form shows values without an editor, so they are copied as they are.
  if (lock === null || lock === "unsupported") return true;
  // openBIS refuses the copy without them, and nobody can enter them.
  return assignment.mandatory && lock !== "computed";
}

/**
 * The values a new entity takes over from another one of the same type. Left
 * out are values that have to be unique, comments, what openBIS computes, and
 * optional values that a script manages or that the forms hide.
 */
export function copyableProperties(
  assignments: readonly PropertyAssignment[],
  properties: RawPropertyValues,
): RawPropertyValues {
  const copied: RawPropertyValues = {};
  for (const assignment of assignments) {
    const { code } = assignment.propertyType;
    if (isCopied(assignment) && !isEmptyRawValue(properties[code])) {
      copied[code] = properties[code];
    }
  }
  return copied;
}
