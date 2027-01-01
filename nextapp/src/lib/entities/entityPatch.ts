import type { RawPropertyValues } from "@/lib/properties/model";
import type { PropertySaveResult } from "@/lib/properties/form/propertySave";

/**
 * Changes to the parents or the children of an object, by permId. Never the
 * whole list: openBIS leaves out related objects the user may not see, and
 * writing the list back would remove them.
 */
export interface RelationPatch {
  add: string[];
  remove: string[];
}

/** The linked permIds of a new object, for which the whole list is known. */
export function applyRelationPatch(
  permIds: readonly string[],
  { add, remove }: RelationPatch = { add: [], remove: [] },
): string[] {
  return [...permIds.filter((permId) => !remove.includes(permId)), ...add];
}

/**
 * Changes to one entity, sent in one update. Every editable part of the page
 * fills its own field; an empty patch means that nothing changed.
 */
export interface EntityPatch {
  /** Only the changed properties (see `toPropertyPatch`). */
  properties?: RawPropertyValues;
  /** HTML; `null` clears it. Only spaces and projects have one. */
  description?: string | null;
  /**
   * The values the changes started from, by property code; the description has
   * the code of `DESCRIPTION_PROPERTY`. Saving compares them with those in
   * openBIS, to find what someone else changed in the meantime.
   */
  before?: RawPropertyValues;
  /** Only objects have them so far. */
  parents?: RelationPatch;
  children?: RelationPatch;
}

/** Outcome of the update: everything was saved, or nothing. */
export type EntitySaveResult =
  | { ok: true }
  | (Extract<PropertySaveResult, { ok: false }> & {
      /** Concerns the code of a new entity, e.g. because it is taken. */
      codeError?: string;
    });

/** Saves the changes of the entity of a page. */
export type SaveEntity = (patch: EntityPatch) => Promise<EntitySaveResult>;

/** Joins the changes of all parts into the one patch that is sent. */
export function mergeEntityPatches(
  patches: readonly EntityPatch[],
): EntityPatch {
  const merged: EntityPatch = {};
  for (const patch of patches) {
    const { properties, description, before, parents, children } = patch;
    if (properties) merged.properties = { ...merged.properties, ...properties };
    if (before) merged.before = { ...merged.before, ...before };
    if (description !== undefined) merged.description = description;
    if (parents) merged.parents = parents;
    if (children) merged.children = children;
  }
  return merged;
}
