import { getPropertyCodec } from "../codecs/codecRegistry";
import { normalizeTextInput } from "../codecs/textCodecs";
import { toEntries } from "../listEntries";
import { getEntryType } from "../listProperty";
import type {
  PropertyAssignment,
  PropertyTypeDefinition,
  RawPropertyValue,
} from "../model";

/**
 * Why a property cannot be edited:
 *
 * - `computed`: a dynamic property, openBIS computes the value;
 * - `managed`: a managed property, only its script's own form may write it;
 * - `hidden`: the type's settings keep it out of edit forms, or it is the
 *   comment log, which has a section of its own;
 * - `legacy`: a MATERIAL reference, removed in openBIS 7;
 * - `unsupported`: NextLaBIS has no editor that keeps the value intact yet;
 * - `lossy`: the text field of an array would change entries nobody touched;
 * - `long`: the array is too long to be edited as text;
 * - `many`: too many values to give each an input of its own.
 */
export type PropertyLockReason =
  | "computed"
  | "managed"
  | "hidden"
  | "legacy"
  | "unsupported"
  | "lossy"
  | "long"
  | "many";

/** Longer arrays make typing slow, and nobody edits them by hand. */
export const MAX_EDITABLE_ENTRIES = 1000;

/** Most values of a multi-value property that get an input each. */
export const MAX_REPEATED_ENTRIES = 200;

/** Completes "Not editable: …" for the user. */
export const PROPERTY_LOCK_TEXT: Record<PropertyLockReason, string> = {
  computed: "openBIS computes this value",
  managed: "a script in openBIS manages this value",
  hidden: "openBIS hides this property in forms",
  legacy: "materials are deprecated in openBIS",
  unsupported: "NextLaBIS has no editor for this kind of value yet",
  lossy:
    "an entry is empty, or has line breaks or outer spaces that would get lost",
  long: `the list has more than ${MAX_EDITABLE_ENTRIES} entries`,
  many: `the property has more than ${MAX_REPEATED_ENTRIES} values`,
};

/**
 * Whether the field of a multi-value property repeats the one of a single
 * value. Terms and objects have a picker for all of them.
 */
export const isRepeated = ({ dataType, multiValue }: PropertyTypeDefinition) =>
  multiValue === true &&
  dataType !== "CONTROLLEDVOCABULARY" &&
  dataType !== "OBJECT";

/** Why this stored list cannot be edited, although its type can. */
function getListLock(
  propertyType: PropertyTypeDefinition,
  raw: RawPropertyValue,
): PropertyLockReason | null {
  const { dataType } = propertyType;
  const entries = toEntries(raw);
  if (entries.length > MAX_EDITABLE_ENTRIES) return "long";
  if (isRepeated(propertyType)) {
    if (entries.length > MAX_REPEATED_ENTRIES) return "many";
    if (dataType.startsWith("ARRAY_")) {
      const arrayType = { ...propertyType, multiValue: false };
      const locks = entries.map((entry) => getListLock(arrayType, entry));
      return locks.find((lock) => lock !== null) ?? null;
    }
  }
  // The input has a line per text.
  const isKept = (text: string) =>
    normalizeTextInput(text) === text && !/[\r\n]/.test(text);
  return (dataType === "ARRAY_STRING" || dataType === "VARCHAR") &&
    entries.some((entry) => !isKept(String(entry ?? "")))
    ? "lossy"
    : null;
}

/**
 * Tells why a property is not editable, or returns `null` when it is. The one
 * place for this rule: the form uses it to lock fields, the patch to never
 * write a locked property. `managedInternally` does not lock (it protects
 * the definition, not the value). A frozen entity is locked as a whole by the
 * form.
 *
 * @param raw The stored value, for which an array can be locked as well
 */
export function getPropertyLock(
  assignment: PropertyAssignment,
  raw?: RawPropertyValue,
): PropertyLockReason | null {
  const { propertyType, plugin, showInEditView } = assignment;
  if (plugin?.type === "DYNAMIC_PROPERTY") return "computed";
  if (plugin?.type === "MANAGED_PROPERTY") return "managed";
  if (!showInEditView || isCommentLog(assignment)) return "hidden";
  if (propertyType.dataType === "MATERIAL") return "legacy";
  if (getPropertyCodec(propertyType) === null) return "unsupported";
  if (isSpreadsheet(assignment)) return "unsupported";
  return getEntryType(propertyType)
    ? getListLock(propertyType, raw ?? null)
    : null;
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
