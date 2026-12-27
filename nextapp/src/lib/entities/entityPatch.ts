import type { RawPropertyValues } from "@/lib/properties/model";
import type { PropertySaveResult } from "@/lib/properties/form/propertySave";

/**
 * Changes to one entity, sent in one update. Every editable part of the page
 * fills its own field; an empty patch means that nothing changed.
 */
export interface EntityPatch {
  /** Only the changed properties (see `toPropertyPatch`). */
  properties?: RawPropertyValues;
  /** HTML; `null` clears it. Only spaces and projects have one. */
  description?: string | null;
}

/** Outcome of the update: everything was saved, or nothing. */
export type EntitySaveResult =
  | { ok: true }
  | (Extract<PropertySaveResult, { ok: false }> & {
      /** Concerns the code of a new entity, e.g. because it is taken. */
      codeError?: string;
    });

/** Saves the changes of an entity. */
export type SaveEntity = (patch: EntityPatch) => Promise<EntitySaveResult>;

/** Joins the changes of all parts into the one patch that is sent. */
export function mergeEntityPatches(
  patches: readonly EntityPatch[],
): EntityPatch {
  const merged: EntityPatch = {};
  for (const { properties, description } of patches) {
    if (properties) merged.properties = { ...merged.properties, ...properties };
    if (description !== undefined) merged.description = description;
  }
  return merged;
}
