/**
 * Local draft of an entity's unsaved property changes, independent of React
 * and of where it is stored. It protects against a crash or a closed tab; it
 * is no archive, and openBIS never sees it.
 */
import { isExpiredDraft, type LocalDraft } from "@/lib/drafts/draftAge";
import {
  isSamePropertyValue,
  propertyFieldKey,
  type InvalidStoredValue,
} from "./formValues";
import type {
  PropertyAssignment,
  PropertyDataType,
  RawPropertyValue,
  RawPropertyValues,
} from "../model";
import {
  findObjectReference,
  type ObjectReferenceOption,
} from "../codecs/objectCodecs";
import { toEntries } from "../listEntries";
import { getPropertyLock } from "./propertyAccess";
import { getRawPropertyValue } from "../rawPropertyValue";

/** Raise when the format changes; drafts of other versions are ignored. */
export const PROPERTY_DRAFT_VERSION = 2;

/** One unsaved change. */
export interface PropertyDraftEntry {
  dataType: PropertyDataType;
  multiValue?: boolean;
  /** Raw value stored in openBIS when the user changed it. */
  base: RawPropertyValue;
  /** Raw value to save; `null` unsets the property. */
  value: RawPropertyValue;
  /** Input that does not parse yet, e.g. half-written JSON; wins over `value`. */
  input?: InvalidStoredValue;
  /** Objects `value` refers to, which the entity does not know yet. */
  objects?: readonly ObjectReferenceOption[];
}

/** Changes by property code. */
export type PropertyDraftEntries = Record<string, PropertyDraftEntry>;

export interface PropertyDraft extends LocalDraft {
  version: typeof PROPERTY_DRAFT_VERSION;
  properties: PropertyDraftEntries;
}

/**
 * The unsaved changes of a form, or `null` when there are none.
 *
 * @param stored - Raw values in openBIS the changes are based on
 * @param patch - Changed values, from `toPropertyPatch`
 * @param inputs - Input that does not parse, by form field key
 * @param picked - Objects the user chose for `OBJECT` properties
 */
export function toDraftEntries(
  assignments: readonly PropertyAssignment[],
  stored: RawPropertyValues,
  patch: RawPropertyValues,
  inputs: Record<string, InvalidStoredValue>,
  picked: readonly ObjectReferenceOption[] = [],
): PropertyDraftEntries | null {
  const entries: PropertyDraftEntries = {};
  for (const { propertyType } of assignments) {
    const { code, dataType, multiValue } = propertyType;
    const input = inputs[propertyFieldKey(code)];
    if (!(code in patch) && !input) continue;
    const base = getRawPropertyValue(stored, code);
    const value = code in patch ? (patch[code] ?? null) : base;
    const objects =
      dataType === "OBJECT"
        ? toEntries(value).flatMap(
            (entry) => findObjectReference(String(entry), picked) ?? [],
          )
        : [];
    entries[code] = {
      dataType,
      ...(multiValue && { multiValue }),
      base,
      value,
      ...(input && { input }),
      ...(objects.length > 0 && { objects }),
    };
  }
  return Object.keys(entries).length > 0 ? entries : null;
}

/** Reads what a browser returned; `null` unless it is a usable draft. */
export function parsePropertyDraft(
  stored: unknown,
  now: number,
): PropertyDraft | null {
  if (typeof stored !== "object" || stored === null) return null;
  const draft = stored as Partial<PropertyDraft>;
  if (
    draft.version !== PROPERTY_DRAFT_VERSION ||
    typeof draft.savedAt !== "number" ||
    typeof draft.properties !== "object" ||
    draft.properties === null ||
    isExpiredDraft(stored, now)
  ) {
    return null;
  }
  return draft as PropertyDraft;
}

/** A change that cannot go back into the form; shown so it can be copied. */
export interface UnrestorableChange {
  label: string;
  text: string;
}

export interface PropertyDraftPlan {
  /** Changes to put into the form, by property code. */
  restore: PropertyDraftEntries;
  /** Codes in `restore` whose value in openBIS changed since the draft. */
  conflicts: string[];
  /** The property is gone, has another data type or is locked now. */
  dropped: UnrestorableChange[];
}

/**
 * Compares a draft with the entity as loaded now, property by property.
 * Returns `null` when nothing is left to restore, e.g. because the save went
 * through before the browser crashed.
 */
export function planDraftRestore(
  assignments: readonly PropertyAssignment[],
  stored: RawPropertyValues,
  draft: PropertyDraft,
  { frozen = false }: { frozen?: boolean } = {},
): PropertyDraftPlan | null {
  const plan: PropertyDraftPlan = { restore: {}, conflicts: [], dropped: [] };
  const byCode = new Map(assignments.map((a) => [a.propertyType.code, a]));

  for (const [code, entry] of Object.entries(draft.properties)) {
    const assignment = byCode.get(code);
    const current = getRawPropertyValue(stored, code);
    if (
      frozen ||
      !assignment ||
      assignment.propertyType.dataType !== entry.dataType ||
      Boolean(assignment.propertyType.multiValue) !==
        Boolean(entry.multiValue) ||
      getPropertyLock(assignment, current) !== null
    ) {
      dropChange(plan, assignment?.propertyType.label ?? code, entry);
      continue;
    }
    const { propertyType } = assignment;
    if (
      !entry.input &&
      isSamePropertyValue(propertyType, entry.value, current)
    ) {
      continue;
    }
    plan.restore[code] = entry;
    if (!isSamePropertyValue(propertyType, entry.base, current)) {
      plan.conflicts.push(code);
    }
  }

  const isEmpty =
    Object.keys(plan.restore).length === 0 && plan.dropped.length === 0;
  return isEmpty ? null : plan;
}

function dropChange(
  plan: PropertyDraftPlan,
  label: string,
  entry: PropertyDraftEntry,
) {
  plan.dropped.push({
    label,
    text:
      entry.input?.text ??
      (Array.isArray(entry.value)
        ? entry.value.join("; ")
        : String(entry.value ?? "(emptied)")),
  });
}
