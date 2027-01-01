import type { PropertyAssignment } from "@/lib/properties/model";
import type { EntityTypeDetails } from "./model";

/** Why the type for files is read-only. */
export const FILES_TYPE_NOTE =
  "openBIS stores the files of objects and collections in hidden datasets of this type. No page shows the properties of these datasets, so none can be added here.";

/** Whether openBIS 7 uses the type for files of objects and collections. */
export const isFilesType = ({
  kind,
  code,
  isInternal,
}: Pick<EntityTypeDetails, "kind" | "code" | "isInternal">): boolean =>
  kind === "DATASET" && code === "FILES" && isInternal;

/** Whether the editor has anything to offer for the fields of a type. */
export const canEditFields = (type: EntityTypeDetails): boolean =>
  !isFilesType(type) ||
  type.assignments.some(({ managedInternally }) => !managedInternally);

/**
 * Whether a property can be mandatory. openBIS 7 refuses to make one mandatory
 * in an internal type, but leaves one alone that already is.
 */
export const canBeMandatory = (
  { isInternal }: Pick<EntityTypeDetails, "isInternal">,
  stored: PropertyAssignment | undefined,
  isOpenbis7: boolean,
): boolean => !isInternal || !isOpenbis7 || stored?.mandatory === true;
