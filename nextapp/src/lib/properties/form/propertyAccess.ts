import { getPropertyCodec } from "../codecs/codecRegistry";
import type { PropertyAssignment } from "../model";

/**
 * Why a property cannot be edited:
 *
 * - `computed`: a dynamic property, openBIS computes the value;
 * - `managed`: a managed property, only its script's own form may write it;
 * - `hidden`: the type's settings keep it out of edit forms, or it is the
 *   comment log, which has a section of its own;
 * - `legacy`: a MATERIAL reference, removed in openBIS 7;
 * - `unsupported`: NextLaBIS has no editor that keeps the value intact yet.
 */
export type PropertyLockReason =
  "computed" | "managed" | "hidden" | "legacy" | "unsupported";

/** Completes "Not editable: …" for the user. */
export const PROPERTY_LOCK_TEXT: Record<PropertyLockReason, string> = {
  computed: "openBIS computes this value",
  managed: "a script in openBIS manages this value",
  hidden: "openBIS hides this property in forms",
  legacy: "materials are deprecated in openBIS",
  unsupported: "NextLaBIS has no editor for this kind of value yet",
};

/**
 * Tells why a property is not editable, or returns `null` when it is. The one
 * place for this rule: the form uses it to lock fields, the patch to never
 * write a locked property. `managedInternally` does not lock (it protects
 * the definition, not the value). A frozen entity is locked as a whole by the
 * form.
 */
export function getPropertyLock(
  assignment: PropertyAssignment,
): PropertyLockReason | null {
  const { propertyType, plugin, showInEditView } = assignment;
  if (plugin?.type === "DYNAMIC_PROPERTY") return "computed";
  if (plugin?.type === "MANAGED_PROPERTY") return "managed";
  if (!showInEditView || isCommentLog(assignment)) return "hidden";
  if (propertyType.dataType === "MATERIAL") return "legacy";
  if (getPropertyCodec(propertyType) === null) return "unsupported";
  if (isSpreadsheet(assignment)) return "unsupported";
  return null;
}

/**
 * Whether the property holds the comments of the openBIS ELN: `XMLCOMMENTS`,
 * on 20.10 `$XMLCOMMENTS`. A lab can have a property of its own with the
 * code, but only those of openBIS are managed internally.
 */
export function isCommentLog({ propertyType }: PropertyAssignment): boolean {
  return (
    propertyType.dataType === "XML" &&
    propertyType.managedInternally === true &&
    /^\$?XMLCOMMENTS$/.test(propertyType.code)
  );
}

/**
 * The ELN stores a spreadsheet as Base64 inside XML. Edited as plain XML it
 * would no longer open there.
 */
export function isSpreadsheet({ propertyType }: PropertyAssignment): boolean {
  return (
    propertyType.dataType === "XML" &&
    propertyType.metaData?.custom_widget?.toUpperCase() === "SPREADSHEET"
  );
}
